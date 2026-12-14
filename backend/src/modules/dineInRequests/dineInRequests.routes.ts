import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  BusinessCategory,
  DineInRequestStatus,
  ShopVerificationStatus,
  normalizeIndianPhone,
} from '@mahii/shared';
import {
  DineInRequestModel,
  isDatabaseConnected,
  type IProduct,
  type IShop,
  ProductModel,
  ShopModel,
} from '@mahii/database';
import { verifyAccessToken } from '../../utils/jwt';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const dineInRequestsRouter = Router();

const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many table order requests. Please wait a moment and try again.',
    error: { code: 'RATE_LIMITED' },
  },
});

const createDineInRequestSchema = z.object({
  shopId: z.string().min(10, 'Valid hotel/shop ID is required'),
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters)')
    .max(100),
  customerPhone: z.string().trim().max(20).optional().or(z.literal('')),
  tableNumber: z
    .string()
    .trim()
    .min(1, 'Please enter or select your table number')
    .max(20),
  specialRequirements: z.string().trim().max(400).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        productId: z.string().min(10),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Please select at least one food dish from the menu'),
});

function makeRequestRef(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomInt(100000, 999999);
  return `TBL-${year}-${code}`;
}

function extractOptionalCustomerId(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    return verifyAccessToken(token).sub;
  } catch {
    return null;
  }
}

function safeTokenMatch(expected: string, actual: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(actual, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * POST /api/v1/dine-in-requests
 * Guest-friendly (no registration required) walk-in table order & approval request.
 */
dineInRequestsRouter.post(
  '/',
  createLimiter,
  validateBody(createDineInRequestSchema),
  async (req, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof createDineInRequestSchema>;

      let normalizedPhone: string | undefined;
      if (body.customerPhone && body.customerPhone.trim().length > 0) {
        const parsed = normalizeIndianPhone(body.customerPhone);
        if (!parsed) {
          sendError(
            res,
            400,
            'Enter a valid 10-digit Indian mobile number (+91) or leave phone blank',
            'INVALID_PHONE'
          );
          return;
        }
        normalizedPhone = parsed;
      }

      const shop = await ShopModel.findOne({
        _id: body.shopId,
        verificationStatus: ShopVerificationStatus.APPROVED,
        deletedAt: null,
      }).lean<IShop>();

      if (!shop) {
        sendError(res, 404, 'Approved hotel or shop not found', 'SHOP_NOT_FOUND');
        return;
      }

      if (shop.category === BusinessCategory.HOTEL && !shop.isHotelActive) {
        sendError(
          res,
          400,
          'This hotel is not currently accepting table orders',
          'HOTEL_NOT_ACTIVE'
        );
        return;
      }

      // Merge duplicate productIds cleanly so item quantities and totals are exact
      const mergedQuantities = new Map<string, number>();
      for (const item of body.items) {
        mergedQuantities.set(item.productId, (mergedQuantities.get(item.productId) ?? 0) + item.quantity);
      }

      const productIds = Array.from(mergedQuantities.keys());
      const dbProducts = await ProductModel.find({
        _id: { $in: productIds },
        shopId: shop._id,
        isAvailable: true,
        isSoldOut: false,
        deletedAt: null,
      }).lean<IProduct[]>();

      const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

      const itemSnapshots = [];
      let totalDishCount = 0;
      let totalPaise = 0;

      for (const [productId, quantity] of mergedQuantities.entries()) {
        const product = productMap.get(productId);
        if (!product) {
          sendError(
            res,
            400,
            `Menu item ${productId} is sold out or unavailable at this hotel`,
            'INVALID_MENU_ITEM'
          );
          return;
        }
        const unitPricePaise = product.discountPricePaise ?? product.pricePaise;
        const lineTotalPaise = unitPricePaise * quantity;
        totalDishCount += quantity;
        totalPaise += lineTotalPaise;

        itemSnapshots.push({
          productId: product._id,
          nameSnapshot: product.name,
          dietaryType: product.dietaryType,
          unitPricePaise,
          quantity,
          lineTotalPaise,
        });
      }

      const customerId = extractOptionalCustomerId(req.headers.authorization);
      const trackingToken = crypto.randomBytes(16).toString('hex');

      const created = await DineInRequestModel.create({
        requestRef: makeRequestRef(),
        trackingToken,
        shopId: shop._id,
        customerId,
        customerName: body.customerName,
        customerPhone: normalizedPhone,
        tableNumber: body.tableNumber.toUpperCase(),
        items: itemSnapshots,
        totalDishCount,
        totalPaise,
        specialRequirements: body.specialRequirements?.trim() || undefined,
        status: DineInRequestStatus.PENDING_APPROVAL,
      });

      sendSuccess(
        res,
        201,
        'Table order submitted! Shop owner approval is pending.',
        {
          request: {
            _id: created._id,
            requestRef: created.requestRef,
            trackingToken: created.trackingToken,
            shopId: created.shopId,
            customerName: created.customerName,
            customerPhone: created.customerPhone,
            tableNumber: created.tableNumber,
            items: created.items,
            totalDishCount: created.totalDishCount,
            totalPaise: created.totalPaise,
            specialRequirements: created.specialRequirements,
            status: created.status,
            createdAt: created.createdAt,
          },
          shop: {
            _id: shop._id,
            name: shop.name,
            slug: shop.slug,
            address: shop.address,
            phone: shop.phone,
          },
        }
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/dine-in-requests/track/:requestRef?token=...
 * Public status polling endpoint for the guest user's live approval tracker.
 */
dineInRequestsRouter.get('/track/:requestRef', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!token) {
      sendError(res, 401, 'Tracking token is required', 'TRACKING_TOKEN_REQUIRED');
      return;
    }

    const doc = await DineInRequestModel.findOne({
      requestRef: req.params.requestRef.trim().toUpperCase(),
    })
      .populate('shopId', 'name slug address phone geo')
      .lean<{
        _id: string;
        requestRef: string;
        trackingToken: string;
        shopId: unknown;
        customerName: string;
        customerPhone?: string;
        tableNumber: string;
        items: unknown[];
        totalDishCount: number;
        totalPaise: number;
        specialRequirements?: string;
        status: DineInRequestStatus;
        rejectionReason?: string;
        approvedAt?: Date;
        completedAt?: Date;
        rejectedAt?: Date;
        createdAt: Date;
        updatedAt: Date;
      }>();

    if (!doc || !safeTokenMatch(doc.trackingToken, token)) {
      sendError(res, 404, 'Table order request not found', 'REQUEST_NOT_FOUND');
      return;
    }

    const { trackingToken: _omit, ...safeRequest } = doc;

    sendSuccess(res, 200, 'Live order status fetched', { request: safeRequest });
  } catch (error) {
    next(error);
  }
});

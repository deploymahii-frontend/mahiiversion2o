import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { FulfillmentType, OrderStatus, ShopVerificationStatus } from '@mahii/shared';
import {
  AddressModel,
  DailyMenuModel,
  DineInSessionModel,
  isDatabaseConnected,
  OrderModel,
  ProductModel,
  ShopModel,
} from '@mahii/database';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const ordersRouter = Router();

const createOrderSchema = z
  .object({
    shopId: z.string().min(10),
    orderType: z.nativeEnum(FulfillmentType).default(FulfillmentType.DINE_IN),
    customerName: z.string().trim().min(2).max(100),
    dineInSessionId: z.string().optional(),
    qrToken: z.string().optional(),
    addressId: z.string().optional(),
    dailyMenuId: z.string().optional(),
    dailyMenuQuantity: z.coerce.number().int().min(1).max(20).optional().default(1),
    specialInstructions: z.string().trim().max(400).optional(),
    items: z
      .array(
        z.object({
          productId: z.string().min(10),
          quantity: z.coerce.number().int().min(1).max(50),
        })
      )
      .optional()
      .default([]),
  })
  .refine((data) => Boolean(data.dailyMenuId || data.items.length > 0), {
    message: 'Select at least one menu item or daily tiffin meal',
    path: ['items'],
  });

function makeOrderNumber(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomInt(100000, 999999);
  return `ORD-${year}-${code}`;
}

ordersRouter.use(requireAuth);

/**
 * POST /api/v1/orders
 * Unified server-validated order creation for DINE_IN, TAKEAWAY, and DELIVERY.
 */
ordersRouter.post('/', validateBody(createOrderSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const body = req.body as z.infer<typeof createOrderSchema>;
    const shop = await ShopModel.findOne({
      _id: body.shopId,
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    }).lean();

    if (!shop) {
      sendError(res, 404, 'Approved shop/hotel not found', 'SHOP_NOT_FOUND');
      return;
    }

    let verifiedSession = null;
    let deliveryAddressSnapshot = null;

    if (body.orderType === FulfillmentType.DINE_IN) {
      if (!body.dineInSessionId && !body.qrToken) {
        sendError(
          res,
          400,
          'An active checked-in table session or table QR token is required for dine-in orders',
          'DINE_IN_SESSION_REQUIRED'
        );
        return;
      }

      const sessionQuery: Record<string, unknown> = {
        shopId: body.shopId,
        customerId: req.auth!.userId,
        status: 'active',
      };
      if (body.dineInSessionId) sessionQuery._id = body.dineInSessionId;
      if (body.qrToken) sessionQuery.qrToken = body.qrToken;

      verifiedSession = await DineInSessionModel.findOne(sessionQuery).lean();
      if (!verifiedSession) {
        sendError(
          res,
          403,
          'No active dine-in table session found for your account at this hotel',
          'INVALID_DINE_IN_SESSION'
        );
        return;
      }
    } else if (body.orderType === FulfillmentType.DELIVERY) {
      if (!body.addressId) {
        sendError(res, 400, 'Select a delivery address', 'ADDRESS_REQUIRED');
        return;
      }
      const addr = await AddressModel.findOne({
        _id: body.addressId,
        userId: req.auth!.userId,
      }).lean<{
        label: string;
        recipientName: string;
        phone: string;
        line1: string;
        area: string;
        city: string;
        pincode: string;
      }>();
      if (!addr) {
        sendError(res, 404, 'Delivery address not found', 'ADDRESS_NOT_FOUND');
        return;
      }
      deliveryAddressSnapshot = {
        label: addr.label,
        recipientName: addr.recipientName,
        phone: addr.phone,
        line1: addr.line1,
        area: addr.area,
        city: addr.city,
        pincode: addr.pincode,
      };
    }

    const itemSnapshots = [];
    let subtotalPaise = 0;

    if (body.dailyMenuId) {
      const dailyMenu = await DailyMenuModel.findOne({
        _id: body.dailyMenuId,
        shopId: body.shopId,
        isActive: true,
      });
      if (!dailyMenu) {
        sendError(res, 404, 'Selected daily mess menu is unavailable', 'DAILY_MENU_NOT_FOUND');
        return;
      }
      if (dailyMenu.availablePlates < body.dailyMenuQuantity) {
        sendError(
          res,
          409,
          `Only ${dailyMenu.availablePlates} plate(s) remaining for ${dailyMenu.title}`,
          'INSUFFICIENT_PLATES'
        );
        return;
      }
      dailyMenu.availablePlates -= body.dailyMenuQuantity;
      await dailyMenu.save();

      const lineTotalPaise = dailyMenu.pricePaise * body.dailyMenuQuantity;
      subtotalPaise += lineTotalPaise;
      itemSnapshots.push({
        productId: dailyMenu._id,
        nameSnapshot: `${dailyMenu.title} (${dailyMenu.mealSlot})`,
        dietaryType: dailyMenu.dietaryType,
        unitPricePaise: dailyMenu.pricePaise,
        quantity: body.dailyMenuQuantity,
        lineTotalPaise,
      });
    }

    if (body.items.length > 0) {
      const productIds = body.items.map((i) => i.productId);
      const dbProducts = await ProductModel.find({
        _id: { $in: productIds },
        shopId: body.shopId,
        isAvailable: true,
        isSoldOut: false,
        deletedAt: null,
      }).lean();

      const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

      for (const reqItem of body.items) {
        const product = productMap.get(reqItem.productId);
        if (!product) {
          sendError(
            res,
            400,
            `Menu item ${reqItem.productId} is unavailable or does not belong to this shop`,
            'INVALID_MENU_ITEM'
          );
          return;
        }
        const unitPricePaise = product.discountPricePaise ?? product.pricePaise;
        const lineTotalPaise = unitPricePaise * reqItem.quantity;
        subtotalPaise += lineTotalPaise;
        itemSnapshots.push({
          productId: product._id,
          nameSnapshot: product.name,
          dietaryType: product.dietaryType,
          unitPricePaise,
          quantity: reqItem.quantity,
          lineTotalPaise,
        });
      }
    }

    // Delivery fee: ₹25 (2500 paise) below ₹300, free delivery at ₹300+
    const deliveryFeePaise =
      body.orderType === FulfillmentType.DELIVERY ? (subtotalPaise >= 30000 ? 0 : 2500) : 0;
    const taxPaise = 0;
    const totalPaise = subtotalPaise + deliveryFeePaise + taxPaise;

    const order = await OrderModel.create({
      orderNumber: makeOrderNumber(),
      orderType: body.orderType,
      shopId: body.shopId,
      customerId: req.auth!.userId,
      customerName: body.customerName,
      bookingId: verifiedSession ? (verifiedSession as any).bookingId : null,
      dineInSessionId: verifiedSession ? (verifiedSession as any)._id : null,
      dailyMenuId: body.dailyMenuId ?? null,
      tableId: verifiedSession ? (verifiedSession as any).tableId : null,
      tableNumber: verifiedSession ? (verifiedSession as any).tableNumber : undefined,
      deliveryAddressSnapshot,
      items: itemSnapshots,
      subtotalPaise,
      deliveryFeePaise,
      taxPaise,
      totalPaise,
      specialInstructions: body.specialInstructions,
      paymentMethod: body.orderType === FulfillmentType.DINE_IN ? 'pay_at_hotel' : 'cod',
      paymentStatus: 'pending',
      orderStatus: OrderStatus.NEW,
    });

    sendSuccess(res, 201, 'Order placed successfully', { order });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/orders/my
 */
ordersRouter.get('/my', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', { orders: [] });
      return;
    }

    const orders = await OrderModel.find({ customerId: req.auth!.userId })
      .populate('shopId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    sendSuccess(res, 200, 'Customer orders fetched', { orders });
  } catch (error) {
    next(error);
  }
});

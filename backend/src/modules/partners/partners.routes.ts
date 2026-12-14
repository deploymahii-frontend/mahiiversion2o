import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  BookingApprovalMode,
  BookingStatus,
  BusinessCategory,
  DietaryType,
  DineInRequestStatus,
  FulfillmentType,
  OrderStatus,
  ShopVerificationStatus,
  UserRole,
  normalizeIndianPhone,
} from '@mahii/shared';
import {
  DailyMenuModel,
  DineInRequestModel,
  DineInSessionModel,
  HotelAnalyticsEventModel,
  HotelBookingModel,
  HotelSettingsModel,
  HotelTableModel,
  isDatabaseConnected,
  OrderModel,
  ProductModel,
  ReviewModel,
  ShopModel,
} from '@mahii/database';
import { computeSlotAvailability } from '../bookings/availability.service';
import { AuthenticatedRequest, requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const partnersRouter = Router();

const createShopSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(140),
  category: z.nativeEnum(BusinessCategory),
  description: z.string().trim().max(600).optional(),
  phone: z.string().trim().min(10, 'Valid Indian phone number is required'),
  email: z.string().trim().email().optional().or(z.literal('')),
  address: z.object({
    line1: z.string().trim().min(3, 'Address line is required'),
    area: z.string().trim().min(2, 'Area/Locality is required'),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2).default('Maharashtra'),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code'),
  }),
  cuisineTypes: z.array(z.string().trim()).optional().default([]),
  facilities: z.array(z.string().trim()).optional().default([]),
  priceTier: z.enum(['₹', '₹₹', '₹₹₹']).optional().default('₹₹'),
  operatingHoursSummary: z.string().trim().max(120).optional().default('10:00 AM - 10:30 PM'),
  fulfillmentModes: z.array(z.nativeEnum(FulfillmentType)).optional(),
  fssaiNumber: z.string().trim().max(30).optional(),
  gstNumber: z.string().trim().max(30).optional(),
  hotelConfig: z
    .object({
      approvalMode: z.nativeEnum(BookingApprovalMode).default(BookingApprovalMode.MANUAL),
      totalCapacity: z.coerce.number().int().min(1).max(1000).default(24),
      tableCount: z.coerce.number().int().min(1).max(100).default(6),
      slotDurationMinutes: z.coerce.number().int().min(15).max(240).default(60),
      maxGuestsPerBooking: z.coerce.number().int().min(1).max(50).default(10),
    })
    .optional(),
});

const updateShopSchema = z.object({
  description: z.string().trim().max(600).optional(),
  operatingHoursSummary: z.string().trim().max(120).optional(),
  cuisineTypes: z.array(z.string().trim()).optional(),
  facilities: z.array(z.string().trim()).optional(),
  isOpenNow: z.boolean().optional(),
  isHotelActive: z.boolean().optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Item name is required').max(140),
  description: z.string().trim().max(500).optional(),
  categoryName: z.string().trim().min(2).max(60).default('Main Course'),
  dietaryType: z.nativeEnum(DietaryType).default(DietaryType.VEG),
  pricePaise: z.coerce.number().int().min(100, 'Minimum price is ₹1 (100 paise)'),
  prepTimeMinutes: z.coerce.number().int().min(1).max(240).default(20),
});

const updateProductSchema = z.object({
  isAvailable: z.boolean().optional(),
  isSoldOut: z.boolean().optional(),
  pricePaise: z.coerce.number().int().min(100).optional(),
});

const createTableSchema = z.object({
  tableNumber: z.string().trim().min(1).max(20),
  capacity: z.coerce.number().int().min(1).max(30),
  tableType: z.enum(['regular', 'family', 'ac', 'outdoor', 'cabin']).default('regular'),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'mahii-shop'}-${suffix}`;
}

partnersRouter.use(
  requireAuth,
  requireRole(UserRole.BUSINESS_PARTNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
);

/**
 * GET /api/v1/partners/shops
 * Lists shops/hotels owned by the authenticated business partner.
 */
partnersRouter.get('/shops', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shops = await ShopModel.find({
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .lean();

    const shopIds = shops.map((s) => s._id);
    const [settingsList, tablesList] = await Promise.all([
      HotelSettingsModel.find({ shopId: { $in: shopIds } }).lean(),
      HotelTableModel.find({ shopId: { $in: shopIds } }).sort({ tableNumber: 1 }).lean(),
    ]);

    const enriched = shops.map((shop) => ({
      ...shop,
      hotelSettings: settingsList.find((hs) => String(hs.shopId) === String(shop._id)) ?? null,
      tables: tablesList.filter((t) => String(t.shopId) === String(shop._id)),
    }));

    sendSuccess(res, 200, 'Partner shops fetched', { shops: enriched });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/partners/shops
 * Registers a new business/hotel in PENDING_REVIEW status.
 */
partnersRouter.post(
  '/shops',
  validateBody(createShopSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof createShopSchema>;
      const normalizedPhone = normalizeIndianPhone(body.phone);
      if (!normalizedPhone) {
        sendError(res, 400, 'Enter a valid 10-digit Indian mobile number (+91)', 'INVALID_PHONE');
        return;
      }

      const isHotelOrDining =
        body.category === BusinessCategory.HOTEL || body.category === BusinessCategory.RESTAURANT;
      const defaultModes = isHotelOrDining
        ? [FulfillmentType.DINE_IN, FulfillmentType.TAKEAWAY, FulfillmentType.DELIVERY]
        : [FulfillmentType.DELIVERY, FulfillmentType.TAKEAWAY];

      const shop = await ShopModel.create({
        ownerUserId: req.auth!.userId,
        name: body.name,
        slug: toSlug(body.name),
        category: body.category,
        description: body.description,
        phone: normalizedPhone,
        email: body.email || undefined,
        address: body.address,
        cuisineTypes: body.cuisineTypes,
        facilities: body.facilities,
        priceTier: body.priceTier,
        operatingHoursSummary: body.operatingHoursSummary,
        fulfillmentModes:
          body.fulfillmentModes && body.fulfillmentModes.length > 0
            ? body.fulfillmentModes
            : defaultModes,
        fssaiNumber: body.fssaiNumber || undefined,
        gstNumber: body.gstNumber || undefined,
        verificationStatus: ShopVerificationStatus.PENDING_REVIEW,
        isHotelActive: false,
      });

      let hotelSettings = null;
      let tables: unknown[] = [];

      if (isHotelOrDining) {
        const cfg = body.hotelConfig ?? {
          approvalMode: BookingApprovalMode.MANUAL,
          totalCapacity: 24,
          tableCount: 6,
          slotDurationMinutes: 60,
          maxGuestsPerBooking: 10,
        };

        hotelSettings = await HotelSettingsModel.create({
          shopId: shop._id,
          approvalMode: cfg.approvalMode,
          totalCapacity: cfg.totalCapacity,
          slotDurationMinutes: cfg.slotDurationMinutes,
          maxGuestsPerBooking: cfg.maxGuestsPerBooking,
        });

        const perTableSeats = Math.max(2, Math.floor(cfg.totalCapacity / Math.max(cfg.tableCount, 1)));
        const tableDocs = Array.from({ length: cfg.tableCount }, (_, i) => ({
          shopId: shop._id,
          tableNumber: `T${String(i + 1).padStart(2, '0')}`,
          capacity: perTableSeats,
          tableType: i % 2 === 0 ? 'family' : 'regular',
          isAvailable: true,
        }));
        tables = await HotelTableModel.insertMany(tableDocs);
      }

      sendSuccess(res, 201, 'Business submitted for Admin verification', {
        shop,
        hotelSettings,
        tables,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /api/v1/partners/shops/:shopId
 * Owner updates own shop profile or activates hotel listing once admin-approved.
 */
partnersRouter.patch(
  '/shops/:shopId',
  validateBody(updateShopSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });

      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof updateShopSchema>;
      if (body.isHotelActive === true && shop.verificationStatus !== ShopVerificationStatus.APPROVED) {
        sendError(
          res,
          403,
          'Hotel listing cannot be activated until Admin verification is approved',
          'APPROVAL_REQUIRED'
        );
        return;
      }

      Object.assign(shop, body);
      await shop.save();
      sendSuccess(res, 200, 'Shop profile updated', { shop });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/partners/shops/:shopId/products
 */
partnersRouter.get('/shops/:shopId/products', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    });
    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const products = await ProductModel.find({ shopId: shop._id, deletedAt: null })
      .sort({ createdAt: -1 })
      .lean();
    sendSuccess(res, 200, 'Menu items fetched', { products });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/partners/shops/:shopId/products
 */
partnersRouter.post(
  '/shops/:shopId/products',
  validateBody(createProductSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const product = await ProductModel.create({
        ...req.body,
        shopId: shop._id,
      });
      sendSuccess(res, 201, 'Menu item added', { product });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /api/v1/partners/shops/:shopId/products/:productId
 */
partnersRouter.patch(
  '/shops/:shopId/products/:productId',
  validateBody(updateProductSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const product = await ProductModel.findOneAndUpdate(
        { _id: req.params.productId, shopId: shop._id, deletedAt: null },
        { $set: req.body },
        { new: true }
      );
      if (!product) {
        sendError(res, 404, 'Menu item not found', 'PRODUCT_NOT_FOUND');
        return;
      }

      sendSuccess(res, 200, 'Menu item updated', { product });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/v1/partners/shops/:shopId/tables
 * Adds a table inside Hotel & Dine-in Management module.
 */
partnersRouter.post(
  '/shops/:shopId/tables',
  validateBody(createTableSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const table = await HotelTableModel.create({
        shopId: shop._id,
        ...req.body,
      });
      sendSuccess(res, 201, 'Hotel table created', { table });
    } catch (error) {
      next(error);
    }
  }
);

const bookingActionSchema = z.object({
  action: z.enum([
    'approve',
    'reject',
    'suggest_time',
    'waitlist',
    'check_in',
    'complete',
    'no_show',
    'cancel',
  ]),
  tableId: z.string().optional(),
  rejectionReason: z.string().trim().max(300).optional(),
  suggestedTimeSlot: z.string().trim().max(40).optional(),
});

const orderStatusSchema = z.object({
  orderStatus: z.enum([
    OrderStatus.ACCEPTED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
    OrderStatus.READY_FOR_PICKUP,
    OrderStatus.SERVED,
    OrderStatus.OUT_FOR_DELIVERY,
    OrderStatus.DELIVERED,
    OrderStatus.COMPLETED,
    OrderStatus.CANCELLED,
  ]),
  cancellationReason: z.string().trim().max(300).optional(),
});

const dailyMenuSchema = z.object({
  menuDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  mealSlot: z.enum(['breakfast', 'lunch', 'dinner']),
  title: z.string().trim().min(2).max(140),
  items: z.array(z.string().trim().min(1)).min(1, 'List at least one dish in the tiffin'),
  dietaryType: z.nativeEnum(DietaryType).default(DietaryType.VEG),
  pricePaise: z.coerce.number().int().min(100),
  availablePlates: z.coerce.number().int().min(0).max(1000).default(30),
});

const dineInRequestActionSchema = z.object({
  action: z.enum(['approve', 'complete', 'reject']),
  rejectionReason: z.string().trim().max(300).optional(),
});

/**
 * GET /api/v1/partners/shops/:shopId/dine-in-requests
 * Lists all walk-in / table menu booking requests with full customer & dish details.
 */
partnersRouter.get('/shops/:shopId/dine-in-requests', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    });
    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const filter: Record<string, unknown> = { shopId: shop._id };
    if (
      statusParam &&
      Object.values(DineInRequestStatus).includes(statusParam as DineInRequestStatus)
    ) {
      filter.status = statusParam;
    }

    const [requests, allForCounts] = await Promise.all([
      DineInRequestModel.find(filter)
        .select('-trackingToken')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      DineInRequestModel.find({ shopId: shop._id }).select('status').lean(),
    ]);

    const counts = {
      pendingApproval: allForCounts.filter(
        (r) => r.status === DineInRequestStatus.PENDING_APPROVAL
      ).length,
      approved: allForCounts.filter((r) => r.status === DineInRequestStatus.APPROVED).length,
      completed: allForCounts.filter((r) => r.status === DineInRequestStatus.COMPLETED).length,
      rejected: allForCounts.filter((r) => r.status === DineInRequestStatus.REJECTED).length,
      total: allForCounts.length,
    };

    sendSuccess(res, 200, 'Walk-in table requests fetched', { requests, counts });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/partners/shops/:shopId/dine-in-requests/:requestId
 * Shop owner approves, completes, or rejects a guest table order request.
 */
partnersRouter.patch(
  '/shops/:shopId/dine-in-requests/:requestId',
  validateBody(dineInRequestActionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const requestDoc = await DineInRequestModel.findOne({
        _id: req.params.requestId,
        shopId: shop._id,
      });
      if (!requestDoc) {
        sendError(res, 404, 'Table order request not found', 'REQUEST_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof dineInRequestActionSchema>;

      if (body.action === 'approve') {
        if (requestDoc.status === DineInRequestStatus.COMPLETED) {
          sendError(res, 400, 'Completed orders cannot be re-approved', 'INVALID_STATE');
          return;
        }
        if (requestDoc.status === DineInRequestStatus.REJECTED) {
          sendError(res, 400, 'Rejected orders cannot be approved', 'INVALID_STATE');
          return;
        }
        requestDoc.status = DineInRequestStatus.APPROVED;
        requestDoc.approvedAt = new Date();
        await requestDoc.save();
        const { trackingToken: _omit, ...safe } = requestDoc.toObject();
        sendSuccess(res, 200, `Table ${requestDoc.tableNumber} order approved!`, {
          request: safe,
        });
        return;
      }

      if (body.action === 'complete') {
        if (requestDoc.status === DineInRequestStatus.REJECTED) {
          sendError(res, 400, 'Rejected orders cannot be completed', 'INVALID_STATE');
          return;
        }
        if (requestDoc.status === DineInRequestStatus.PENDING_APPROVAL) {
          sendError(
            res,
            400,
            'Please approve the order before marking it complete',
            'APPROVAL_REQUIRED'
          );
          return;
        }
        requestDoc.status = DineInRequestStatus.COMPLETED;
        requestDoc.completedAt = new Date();
        await requestDoc.save();
        const { trackingToken: _omit, ...safe } = requestDoc.toObject();
        sendSuccess(res, 200, `Table ${requestDoc.tableNumber} order marked complete!`, {
          request: safe,
        });
        return;
      }

      if (body.action === 'reject') {
        if (requestDoc.status === DineInRequestStatus.COMPLETED) {
          sendError(res, 400, 'Completed orders cannot be rejected', 'INVALID_STATE');
          return;
        }
        requestDoc.status = DineInRequestStatus.REJECTED;
        requestDoc.rejectedAt = new Date();
        requestDoc.rejectionReason =
          body.rejectionReason || 'Unavailable right now. Please check with the counter.';
        await requestDoc.save();
        const { trackingToken: _omit, ...safe } = requestDoc.toObject();
        sendSuccess(res, 200, `Table ${requestDoc.tableNumber} order rejected`, {
          request: safe,
        });
        return;
      }
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/partners/shops/:shopId/bookings
 * Lists all bookings and active dine-in sessions for owner's hotel.
 */
partnersRouter.get('/shops/:shopId/bookings', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    });
    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const [bookings, activeSessions] = await Promise.all([
      HotelBookingModel.find({ shopId: shop._id }).sort({ createdAt: -1 }).limit(60).lean(),
      DineInSessionModel.find({ shopId: shop._id, status: 'active' }).lean(),
    ]);

    sendSuccess(res, 200, 'Hotel bookings fetched', { bookings, activeSessions });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/partners/shops/:shopId/bookings/:bookingId
 * Owner booking lifecycle & atomic table assignment / check-in.
 */
partnersRouter.patch(
  '/shops/:shopId/bookings/:bookingId',
  validateBody(bookingActionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const booking = await HotelBookingModel.findOne({
        _id: req.params.bookingId,
        shopId: shop._id,
      });
      if (!booking) {
        sendError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof bookingActionSchema>;

      if (body.action === 'approve') {
        const availability = await computeSlotAvailability(
          shop._id,
          booking.bookingDate,
          booking.timeSlot,
          booking.guestCount,
          String(booking._id)
        );
        if (!availability.canAccommodate) {
          sendError(
            res,
            409,
            'Cannot approve: seating capacity or suitable table unavailable for this slot',
            'CAPACITY_EXCEEDED'
          );
          return;
        }

        if (body.tableId) {
          const matchingTable = availability.suitableTables.find((t) => t._id === body.tableId);
          if (!matchingTable) {
            sendError(
              res,
              409,
              'Selected table is already booked for this time slot or too small for guests',
              'TABLE_CONFLICT'
            );
            return;
          }
          booking.assignedTableId = matchingTable._id as any;
          booking.assignedTableNumber = matchingTable.tableNumber;
        } else if (availability.suitableTables[0]) {
          booking.assignedTableId = availability.suitableTables[0]._id as any;
          booking.assignedTableNumber = availability.suitableTables[0].tableNumber;
        }

        booking.status = BookingStatus.APPROVED;
        await booking.save();
        sendSuccess(res, 200, 'Booking approved', { booking });
        return;
      }

      if (body.action === 'reject') {
        booking.status = BookingStatus.REJECTED;
        booking.rejectionReason = body.rejectionReason || 'No seating available at requested time.';
        booking.assignedTableId = null;
        booking.assignedTableNumber = undefined;
        await booking.save();
        sendSuccess(res, 200, 'Booking rejected', { booking });
        return;
      }

      if (body.action === 'suggest_time') {
        if (!body.suggestedTimeSlot) {
          sendError(res, 400, 'suggestedTimeSlot is required', 'SUGGESTED_TIME_REQUIRED');
          return;
        }
        booking.suggestedTimeSlot = body.suggestedTimeSlot;
        booking.status = BookingStatus.PENDING;
        await booking.save();
        sendSuccess(res, 200, 'Alternative time suggested to customer', { booking });
        return;
      }

      if (body.action === 'waitlist') {
        booking.status = BookingStatus.WAITLISTED;
        await booking.save();
        sendSuccess(res, 200, 'Booking moved to waitlist', { booking });
        return;
      }

      if (body.action === 'check_in') {
        const targetTableId = body.tableId || (booking.assignedTableId ? String(booking.assignedTableId) : '');
        if (!targetTableId) {
          sendError(res, 400, 'Please select a table number to check in the customer', 'TABLE_REQUIRED');
          return;
        }

        const table = await HotelTableModel.findOne({
          _id: targetTableId,
          shopId: shop._id,
          isAvailable: true,
        });
        if (!table) {
          sendError(res, 404, 'Selected table does not exist or is disabled', 'TABLE_NOT_FOUND');
          return;
        }
        if (table.capacity < booking.guestCount) {
          sendError(
            res,
            400,
            `Table ${table.tableNumber} (${table.capacity} seats) cannot fit ${booking.guestCount} guests`,
            'TABLE_TOO_SMALL'
          );
          return;
        }

        const existingActiveOnTable = await DineInSessionModel.findOne({
          tableId: table._id,
          status: 'active',
        });
        if (existingActiveOnTable) {
          sendError(
            res,
            409,
            `Table ${table.tableNumber} already has an active dine-in session`,
            'TABLE_OCCUPIED'
          );
          return;
        }

        booking.status = BookingStatus.CHECKED_IN;
        booking.assignedTableId = table._id;
        booking.assignedTableNumber = table.tableNumber;
        booking.checkedInAt = new Date();
        await booking.save();

        const session = await DineInSessionModel.create({
          shopId: shop._id,
          bookingId: booking._id,
          customerId: booking.customerId,
          tableId: table._id,
          tableNumber: table.tableNumber,
          customerName: booking.customerName,
          guestCount: booking.guestCount,
          qrToken: `qr-${crypto.randomBytes(6).toString('hex')}`,
          status: 'active',
        });

        sendSuccess(res, 200, `Customer checked in at Table ${table.tableNumber}`, {
          booking,
          session,
        });
        return;
      }

      if (body.action === 'complete') {
        booking.status = BookingStatus.COMPLETED;
        booking.completedAt = new Date();
        await booking.save();

        await DineInSessionModel.updateMany(
          { bookingId: booking._id, status: 'active' },
          { $set: { status: 'completed', endedAt: new Date() } }
        );
        sendSuccess(res, 200, 'Booking visit completed and table released', { booking });
        return;
      }

      if (body.action === 'no_show' || body.action === 'cancel') {
        booking.status =
          body.action === 'no_show' ? BookingStatus.NO_SHOW : BookingStatus.CANCELLED;
        if (body.rejectionReason) booking.rejectionReason = body.rejectionReason;
        await booking.save();

        await DineInSessionModel.updateMany(
          { bookingId: booking._id, status: 'active' },
          { $set: { status: 'cancelled', endedAt: new Date() } }
        );
        sendSuccess(res, 200, `Booking marked as ${booking.status}`, { booking });
        return;
      }
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/partners/shops/:shopId/orders
 * Unified order queue filterable by orderType (dine_in / takeaway / delivery).
 */
partnersRouter.get('/shops/:shopId/orders', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    });
    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const orderType = typeof req.query.orderType === 'string' ? req.query.orderType : '';
    const filter: Record<string, unknown> = { shopId: shop._id };
    if (orderType && Object.values(FulfillmentType).includes(orderType as FulfillmentType)) {
      filter.orderType = orderType;
    }

    const orders = await OrderModel.find(filter).sort({ createdAt: -1 }).limit(60).lean();
    sendSuccess(res, 200, 'Shop orders fetched', { orders });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/partners/shops/:shopId/orders/:orderId/status
 */
partnersRouter.patch(
  '/shops/:shopId/orders/:orderId/status',
  validateBody(orderStatusSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof orderStatusSchema>;
      const order = await OrderModel.findOneAndUpdate(
        { _id: req.params.orderId, shopId: shop._id },
        {
          $set: {
            orderStatus: body.orderStatus,
            ...(body.cancellationReason ? { cancellationReason: body.cancellationReason } : {}),
            ...(body.orderStatus === OrderStatus.COMPLETED ? { paymentStatus: 'paid' } : {}),
          },
        },
        { new: true }
      );

      if (!order) {
        sendError(res, 404, 'Order not found', 'ORDER_NOT_FOUND');
        return;
      }

      sendSuccess(res, 200, `Order status updated to ${body.orderStatus}`, { order });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/partners/shops/:shopId/analytics
 * Hotel & shop performance analytics (views, unique visitors, bookings, dine-in revenue, ratings).
 */
partnersRouter.get('/shops/:shopId/analytics', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    }).lean();

    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const [viewEvents, bookings, orders, walkInRequests, reviews] = await Promise.all([
      HotelAnalyticsEventModel.find({ shopId: (shop as any)._id, eventType: 'profile_view' }).lean(),
      HotelBookingModel.find({ shopId: (shop as any)._id }).lean(),
      OrderModel.find({ shopId: (shop as any)._id, orderStatus: { $ne: OrderStatus.CANCELLED } }).lean(),
      DineInRequestModel.find({
        shopId: (shop as any)._id,
        status: { $ne: DineInRequestStatus.REJECTED },
      }).lean(),
      ReviewModel.find({ shopId: (shop as any)._id, isHidden: false }).sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const totalViews = viewEvents.length;
    const uniqueVisitors = new Set(viewEvents.map((v) => v.visitorHash)).size;
    const totalBookings = bookings.length + walkInRequests.length;
    const approvedBookings =
      bookings.filter((b) =>
        [BookingStatus.APPROVED, BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(b.status)
      ).length +
      walkInRequests.filter((r) =>
        [DineInRequestStatus.APPROVED, DineInRequestStatus.COMPLETED].includes(r.status)
      ).length;
    const rejectedBookings =
      bookings.filter((b) => b.status === BookingStatus.REJECTED).length +
      walkInRequests.filter((r) => r.status === DineInRequestStatus.REJECTED).length;
    const completedVisits =
      bookings.filter((b) => b.status === BookingStatus.COMPLETED).length +
      walkInRequests.filter((r) => r.status === DineInRequestStatus.COMPLETED).length;
    const bookingConversionRate =
      totalViews > 0 ? Number(((totalBookings / totalViews) * 100).toFixed(1)) : 0;

    const dineInOrdersList = orders.filter((o) => o.orderType === FulfillmentType.DINE_IN);
    const activeWalkInOrders = walkInRequests.filter((r) =>
      [DineInRequestStatus.APPROVED, DineInRequestStatus.COMPLETED].includes(r.status)
    );
    const dineInOrders = dineInOrdersList.length + activeWalkInOrders.length;
    const dineInRevenuePaise =
      dineInOrdersList.reduce((sum, o) => sum + (o.totalPaise || 0), 0) +
      activeWalkInOrders.reduce((sum, r) => sum + (r.totalPaise || 0), 0);

    // Aggregate popular menu items across orders & walk-in table orders
    const itemTotals = new Map<string, { name: string; quantity: number; revenuePaise: number }>();
    for (const ord of [...orders, ...activeWalkInOrders]) {
      for (const item of ord.items ?? []) {
        const key = String(item.productId);
        const existing = itemTotals.get(key) ?? { name: item.nameSnapshot, quantity: 0, revenuePaise: 0 };
        existing.quantity += item.quantity;
        existing.revenuePaise += item.lineTotalPaise;
        itemTotals.set(key, existing);
      }
    }
    const popularItems = Array.from(itemTotals.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Group views by dateBucket for last 7 days
    const viewsByDate = new Map<string, number>();
    for (const ev of viewEvents) {
      viewsByDate.set(ev.dateBucket, (viewsByDate.get(ev.dateBucket) ?? 0) + 1);
    }
    const dailyViewsSeries = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
      return {
        label: key.slice(5),
        value: viewsByDate.get(key) ?? 0,
      };
    });

    sendSuccess(res, 200, 'Owner hotel analytics fetched', {
      totalViews,
      uniqueVisitors,
      totalBookings,
      approvedBookings,
      rejectedBookings,
      completedVisits,
      bookingConversionRate,
      dineInOrders,
      dineInRevenuePaise,
      avgRating: (shop as any).avgRating ?? 0,
      reviewCount: (shop as any).reviewCount ?? 0,
      popularItems,
      dailyViewsSeries,
      recentReviews: reviews,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/partners/shops/:shopId/daily-menus
 */
partnersRouter.get('/shops/:shopId/daily-menus', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: req.params.shopId,
      ownerUserId: req.auth!.userId,
      deletedAt: null,
    });
    if (!shop) {
      sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
      return;
    }

    const dailyMenus = await DailyMenuModel.find({ shopId: shop._id })
      .sort({ menuDate: -1, mealSlot: 1 })
      .limit(30)
      .lean();
    sendSuccess(res, 200, 'Daily mess menus fetched', { dailyMenus });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/partners/shops/:shopId/daily-menus
 * Upserts a breakfast / lunch / dinner menu for Mess & Tiffin businesses.
 */
partnersRouter.post(
  '/shops/:shopId/daily-menus',
  validateBody(dailyMenuSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const shop = await ShopModel.findOne({
        _id: req.params.shopId,
        ownerUserId: req.auth!.userId,
        deletedAt: null,
      });
      if (!shop) {
        sendError(res, 404, 'Shop not found for this partner account', 'SHOP_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof dailyMenuSchema>;
      const dailyMenu = await DailyMenuModel.findOneAndUpdate(
        {
          shopId: shop._id,
          menuDate: body.menuDate,
          mealSlot: body.mealSlot,
        },
        {
          $set: {
            title: body.title,
            items: body.items,
            dietaryType: body.dietaryType,
            pricePaise: body.pricePaise,
            availablePlates: body.availablePlates,
            isActive: true,
          },
        },
        { new: true, upsert: true }
      );

      sendSuccess(res, 201, 'Daily mess menu published', { dailyMenu });
    } catch (error) {
      next(error);
    }
  }
);

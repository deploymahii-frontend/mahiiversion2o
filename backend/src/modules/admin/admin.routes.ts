import { Router } from 'express';
import { z } from 'zod';
import {
  BookingStatus,
  BusinessCategory,
  FulfillmentType,
  OrderStatus,
  ShopVerificationStatus,
  UserRole,
} from '@mahii/shared';
import {
  AuditLogModel,
  DeliveryAssignmentModel,
  DeliveryPartnerModel,
  HotelAnalyticsEventModel,
  HotelBookingModel,
  isDatabaseConnected,
  OrderModel,
  ProductModel,
  ReviewModel,
  ShopModel,
  UserModel,
} from '@mahii/database';
import { AuthenticatedRequest, requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const adminRouter = Router();

const verificationSchema = z.object({
  status: z.enum([
    ShopVerificationStatus.APPROVED,
    ShopVerificationStatus.NEEDS_CHANGES,
    ShopVerificationStatus.REJECTED,
    ShopVerificationStatus.SUSPENDED,
  ]),
  reviewNotes: z.string().trim().max(500).optional(),
});

adminRouter.use(
  requireAuth,
  requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.SUPPORT_AGENT)
);

/**
 * GET /api/v1/admin/overview
 * Real live counts from MongoDB version2o.
 */
adminRouter.get('/overview', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Admin endpoint accessible (database disconnected)', {
        actorUserId: req.auth?.userId,
        actorRole: req.auth?.role,
        metrics: {
          totalCustomers: 0,
          totalShops: 0,
          pendingApprovals: 0,
          approvedShops: 0,
          activeHotels: 0,
          totalProducts: 0,
        },
        recentAuditLogs: [],
      });
      return;
    }

    const [
      totalCustomers,
      totalShops,
      pendingApprovals,
      approvedShops,
      activeHotels,
      totalProducts,
      recentAuditLogs,
    ] = await Promise.all([
      UserModel.countDocuments({ role: UserRole.CUSTOMER, deletedAt: null }),
      ShopModel.countDocuments({ deletedAt: null }),
      ShopModel.countDocuments({
        verificationStatus: {
          $in: [ShopVerificationStatus.PENDING_REVIEW, ShopVerificationStatus.NEEDS_CHANGES],
        },
        deletedAt: null,
      }),
      ShopModel.countDocuments({
        verificationStatus: ShopVerificationStatus.APPROVED,
        deletedAt: null,
      }),
      ShopModel.countDocuments({
        category: BusinessCategory.HOTEL,
        verificationStatus: ShopVerificationStatus.APPROVED,
        isHotelActive: true,
        deletedAt: null,
      }),
      ProductModel.countDocuments({ deletedAt: null }),
      AuditLogModel.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    sendSuccess(res, 200, 'Admin overview telemetry fetched', {
      actorUserId: req.auth?.userId,
      actorRole: req.auth?.role,
      metrics: {
        totalCustomers,
        totalShops,
        pendingApprovals,
        approvedShops,
        activeHotels,
        totalProducts,
      },
      recentAuditLogs,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/admin/shops
 * Lists all business/hotel registrations for review.
 */
adminRouter.get('/shops', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', { shops: [] });
      return;
    }

    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const filter: Record<string, unknown> = { deletedAt: null };

    if (status) filter.verificationStatus = status;
    if (category) filter.category = category;

    const shops = await ShopModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    sendSuccess(res, 200, 'Shops fetched for admin review', { shops });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/admin/shops/:shopId/verification
 * Approves, rejects, suspends, or requests changes on a registered business/hotel.
 */
adminRouter.patch(
  '/shops/:shopId/verification',
  requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateBody(verificationSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof verificationSchema>;
      if (
        (body.status === ShopVerificationStatus.REJECTED ||
          body.status === ShopVerificationStatus.NEEDS_CHANGES) &&
        !body.reviewNotes
      ) {
        sendError(
          res,
          400,
          'Please provide reviewNotes explaining why changes/rejection are required',
          'REVIEW_NOTES_REQUIRED'
        );
        return;
      }

      const shop = await ShopModel.findOne({ _id: req.params.shopId, deletedAt: null });
      if (!shop) {
        sendError(res, 404, 'Business not found', 'SHOP_NOT_FOUND');
        return;
      }

      const previousStatus = shop.verificationStatus;
      shop.verificationStatus = body.status;
      shop.reviewNotes = body.reviewNotes;
      if (body.status === ShopVerificationStatus.APPROVED && shop.category === BusinessCategory.HOTEL) {
        // Keep hotel activation controlled by owner setup or allow immediate readiness if configured
        shop.isOpenNow = true;
      }
      if (body.status === ShopVerificationStatus.SUSPENDED || body.status === ShopVerificationStatus.REJECTED) {
        shop.isHotelActive = false;
        shop.isOpenNow = false;
      }
      await shop.save();

      await AuditLogModel.create({
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: `SHOP_VERIFICATION_${body.status.toUpperCase()}`,
        targetEntity: 'Shop',
        targetId: String(shop._id),
        ipAddress: req.ip,
        summary: {
          shopName: shop.name,
          previousStatus,
          newStatus: body.status,
          reviewNotes: body.reviewNotes,
        },
      });

      sendSuccess(res, 200, `Business verification status updated to ${body.status}`, { shop });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/admin/hotels/analytics
 * Platform-wide hotel performance, view counts, bookings, dine-in GMV, ratings, and city breakdown.
 */
adminRouter.get('/hotels/analytics', async (_req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', {
        summary: {
          totalHotels: 0,
          pendingHotels: 0,
          approvedHotels: 0,
          activeHotels: 0,
          suspendedHotels: 0,
          totalViews: 0,
          uniqueVisitors: 0,
          totalBookings: 0,
          confirmedBookings: 0,
          completedVisits: 0,
          dineInOrders: 0,
          dineInGrossPaise: 0,
          totalReviews: 0,
          avgPlatformRating: 0,
        },
        topHotels: [],
        cityStats: [],
      });
      return;
    }

    const hotels = await ShopModel.find({
      category: BusinessCategory.HOTEL,
      deletedAt: null,
    }).lean();

    const hotelIds = hotels.map((h) => h._id);
    const [viewEvents, bookings, orders, reviews] = await Promise.all([
      HotelAnalyticsEventModel.find({ shopId: { $in: hotelIds }, eventType: 'profile_view' }).lean(),
      HotelBookingModel.find({ shopId: { $in: hotelIds } }).lean(),
      OrderModel.find({
        shopId: { $in: hotelIds },
        orderType: FulfillmentType.DINE_IN,
        orderStatus: { $ne: OrderStatus.CANCELLED },
      }).lean(),
      ReviewModel.find({ shopId: { $in: hotelIds }, isHidden: false }).lean(),
    ]);

    const totalHotels = hotels.length;
    const pendingHotels = hotels.filter(
      (h) => h.verificationStatus === ShopVerificationStatus.PENDING_REVIEW
    ).length;
    const approvedHotels = hotels.filter(
      (h) => h.verificationStatus === ShopVerificationStatus.APPROVED
    ).length;
    const activeHotels = hotels.filter(
      (h) => h.verificationStatus === ShopVerificationStatus.APPROVED && h.isHotelActive
    ).length;
    const suspendedHotels = hotels.filter(
      (h) => h.verificationStatus === ShopVerificationStatus.SUSPENDED
    ).length;

    const totalViews = viewEvents.length;
    const uniqueVisitors = new Set(viewEvents.map((v) => v.visitorHash)).size;
    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter((b) =>
      [BookingStatus.APPROVED, BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(b.status)
    ).length;
    const completedVisits = bookings.filter((b) => b.status === BookingStatus.COMPLETED).length;
    const dineInOrders = orders.length;
    const dineInGrossPaise = orders.reduce((sum, o) => sum + (o.totalPaise || 0), 0);
    const totalReviews = reviews.length;
    const avgPlatformRating =
      totalReviews > 0
        ? Number((reviews.reduce((sum, r) => sum + r.overallRating, 0) / totalReviews).toFixed(1))
        : 0;

    const topHotels = hotels
      .map((h) => {
        const idStr = String(h._id);
        const hViews = viewEvents.filter((v) => String(v.shopId) === idStr).length;
        const hBookings = bookings.filter((b) => String(b.shopId) === idStr).length;
        const hOrders = orders.filter((o) => String(o.shopId) === idStr).length;
        return {
          _id: idStr,
          name: h.name,
          city: h.address?.city ?? 'Unknown',
          verificationStatus: h.verificationStatus,
          isHotelActive: h.isHotelActive,
          views: hViews,
          bookings: hBookings,
          dineInOrders: hOrders,
          avgRating: h.avgRating ?? 0,
          reviewCount: h.reviewCount ?? 0,
        };
      })
      .sort((a, b) => b.views - a.views || b.bookings - a.bookings)
      .slice(0, 20);

    const cityMap = new Map<string, { city: string; hotels: number; bookings: number; dineInOrders: number }>();
    for (const h of topHotels) {
      const entry = cityMap.get(h.city) ?? { city: h.city, hotels: 0, bookings: 0, dineInOrders: 0 };
      entry.hotels += 1;
      entry.bookings += h.bookings;
      entry.dineInOrders += h.dineInOrders;
      cityMap.set(h.city, entry);
    }

    sendSuccess(res, 200, 'Admin hotel analytics fetched', {
      summary: {
        totalHotels,
        pendingHotels,
        approvedHotels,
        activeHotels,
        suspendedHotels,
        totalViews,
        uniqueVisitors,
        totalBookings,
        confirmedBookings,
        completedVisits,
        dineInOrders,
        dineInGrossPaise,
        totalReviews,
        avgPlatformRating,
      },
      topHotels,
      cityStats: Array.from(cityMap.values()),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/admin/reviews/:reviewId/moderate
 */
adminRouter.patch(
  '/reviews/:reviewId/moderate',
  requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const isHidden = Boolean(req.body?.isHidden);
      const review = await ReviewModel.findByIdAndUpdate(
        req.params.reviewId,
        { $set: { isHidden } },
        { new: true }
      );
      if (!review) {
        sendError(res, 404, 'Review not found', 'REVIEW_NOT_FOUND');
        return;
      }

      await AuditLogModel.create({
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: isHidden ? 'REVIEW_HIDDEN' : 'REVIEW_RESTORED',
        targetEntity: 'Review',
        targetId: String(review._id),
        ipAddress: req.ip,
      });

      sendSuccess(res, 200, 'Review moderation updated', { review });
    } catch (error) {
      next(error);
    }
  }
);

const assignDeliverySchema = z.object({
  orderId: z.string().min(10),
  deliveryPartnerUserId: z.string().min(10),
  earningPaise: z.coerce.number().int().min(0).optional(),
});

/**
 * GET /api/v1/admin/delivery/queue
 * Lists DELIVERY orders needing dispatch and available Delivery Partners.
 */
adminRouter.get('/delivery/queue', async (_req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', { orders: [], partners: [], assignments: [] });
      return;
    }

    const [orders, partners, assignments] = await Promise.all([
      OrderModel.find({
        orderType: FulfillmentType.DELIVERY,
        orderStatus: {
          $in: [
            OrderStatus.NEW,
            OrderStatus.ACCEPTED,
            OrderStatus.PREPARING,
            OrderStatus.READY,
            OrderStatus.READY_FOR_PICKUP,
          ],
        },
      })
        .populate('shopId', 'name address')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      DeliveryPartnerModel.find()
        .populate('userId', 'fullName phone city')
        .sort({ isOnline: -1 })
        .lean(),
      DeliveryAssignmentModel.find()
        .populate('orderId', 'orderNumber orderStatus totalPaise')
        .populate('deliveryPartnerId', 'fullName phone')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

    const assignedOrderIds = new Set(assignments.map((a) => String((a.orderId as any)?._id ?? a.orderId)));
    const unassignedOrders = orders.filter((o) => !assignedOrderIds.has(String(o._id)));

    sendSuccess(res, 200, 'Delivery dispatch queue fetched', {
      orders: unassignedOrders,
      partners,
      assignments,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/admin/delivery/assign
 * Admin manually assigns a delivery order to a verified delivery partner.
 */
adminRouter.post(
  '/delivery/assign',
  requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  validateBody(assignDeliverySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof assignDeliverySchema>;
      const order = await OrderModel.findOne({
        _id: body.orderId,
        orderType: FulfillmentType.DELIVERY,
      }).populate('shopId', 'name address');

      if (!order) {
        sendError(res, 404, 'Delivery order not found', 'ORDER_NOT_FOUND');
        return;
      }

      const existing = await DeliveryAssignmentModel.findOne({ orderId: order._id }).lean();
      if (existing) {
        sendError(res, 409, 'This order already has a delivery assignment', 'ALREADY_ASSIGNED');
        return;
      }

      const dpUser = await UserModel.findOne({
        _id: body.deliveryPartnerUserId,
        role: UserRole.DELIVERY_PARTNER,
      }).lean<{ _id: string; fullName?: string }>();
      if (!dpUser) {
        sendError(res, 404, 'Delivery partner account not found', 'PARTNER_NOT_FOUND');
        return;
      }

      const shopInfo = order.shopId as any;
      const drop = order.deliveryAddressSnapshot;
      const earningPaise = body.earningPaise ?? Math.max(order.deliveryFeePaise || 2500, 2500);

      const assignment = await DeliveryAssignmentModel.create({
        orderId: order._id,
        shopId: shopInfo._id,
        deliveryPartnerId: dpUser._id,
        assignedByAdminId: req.auth!.userId,
        pickupLabel: `${shopInfo.name}, ${shopInfo.address?.area ?? ''}`,
        dropLabel: drop ? `${drop.line1}, ${drop.area}, ${drop.city} - ${drop.pincode}` : 'Customer Address',
        customerPhone: drop?.phone || 'On file',
        deliveryFeePaise: order.deliveryFeePaise ?? 0,
        earningPaise,
        status: 'assigned',
      });

      await AuditLogModel.create({
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: 'DELIVERY_ASSIGNED',
        targetEntity: 'DeliveryAssignment',
        targetId: String(assignment._id),
        ipAddress: req.ip,
        summary: {
          orderNumber: order.orderNumber,
          deliveryPartner: (dpUser as any).fullName,
        },
      });

      sendSuccess(res, 201, `Delivery assigned to ${(dpUser as any).fullName}`, { assignment });
    } catch (error) {
      next(error);
    }
  }
);

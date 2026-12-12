import { Router } from 'express';
import { z } from 'zod';
import { BookingStatus, OrderStatus } from '@mahii/shared';
import {
  HotelBookingModel,
  isDatabaseConnected,
  OrderModel,
  ReviewModel,
  ShopModel,
  UserModel,
} from '@mahii/database';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const reviewsRouter = Router();

const createReviewSchema = z.object({
  shopId: z.string().min(10),
  bookingId: z.string().min(10).optional(),
  orderId: z.string().min(10).optional(),
  overallRating: z.coerce.number().int().min(1).max(5),
  foodRating: z.coerce.number().int().min(1).max(5),
  serviceRating: z.coerce.number().int().min(1).max(5),
  cleanlinessRating: z.coerce.number().int().min(1).max(5),
  ambienceRating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional(),
});

/**
 * GET /api/v1/reviews/shop/:shopId
 */
reviewsRouter.get('/shop/:shopId', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', {
        reviews: [],
        totalReviews: 0,
        avgRating: 0,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      });
      return;
    }

    const reviews = await ReviewModel.find({
      shopId: req.params.shopId,
      isHidden: false,
    })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    const totalReviews = reviews.length;
    const avgRating =
      totalReviews > 0
        ? Number(
            (reviews.reduce((sum, r) => sum + r.overallRating, 0) / totalReviews).toFixed(1)
          )
        : 0;

    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      distribution[r.overallRating] = (distribution[r.overallRating] ?? 0) + 1;
    }

    sendSuccess(res, 200, 'Hotel reviews fetched', {
      reviews,
      totalReviews,
      avgRating,
      distribution,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/reviews
 * Only verified customers with a COMPLETED booking or COMPLETED/DELIVERED order can submit a review.
 */
reviewsRouter.post(
  '/',
  requireAuth,
  validateBody(createReviewSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof createReviewSchema>;
      if (!body.bookingId && !body.orderId) {
        sendError(
          res,
          400,
          'A completed bookingId or orderId is required to submit a verified review',
          'VERIFIED_VISIT_REQUIRED'
        );
        return;
      }

      if (body.bookingId) {
        const booking = await HotelBookingModel.findOne({
          _id: body.bookingId,
          shopId: body.shopId,
          customerId: req.auth!.userId,
          status: BookingStatus.COMPLETED,
        }).lean();

        if (!booking) {
          sendError(
            res,
            403,
            'Only completed visits at this hotel can be reviewed',
            'VISIT_NOT_COMPLETED'
          );
          return;
        }

        const duplicate = await ReviewModel.findOne({ bookingId: body.bookingId }).lean();
        if (duplicate) {
          sendError(res, 409, 'You have already submitted a review for this visit', 'REVIEW_EXISTS');
          return;
        }
      } else if (body.orderId) {
        const order = await OrderModel.findOne({
          _id: body.orderId,
          shopId: body.shopId,
          customerId: req.auth!.userId,
          orderStatus: { $in: [OrderStatus.COMPLETED, OrderStatus.DELIVERED] },
        }).lean();

        if (!order) {
          sendError(
            res,
            403,
            'Only completed orders can be reviewed',
            'ORDER_NOT_COMPLETED'
          );
          return;
        }

        const duplicate = await ReviewModel.findOne({ orderId: body.orderId }).lean();
        if (duplicate) {
          sendError(res, 409, 'You have already reviewed this order', 'REVIEW_EXISTS');
          return;
        }
      }

      const user = await UserModel.findById(req.auth!.userId).lean<{ fullName?: string }>();
      const review = await ReviewModel.create({
        shopId: body.shopId,
        customerId: req.auth!.userId,
        bookingId: body.bookingId ?? null,
        orderId: body.orderId ?? null,
        customerName: user?.fullName || 'Verified Guest',
        overallRating: body.overallRating,
        foodRating: body.foodRating,
        serviceRating: body.serviceRating,
        cleanlinessRating: body.cleanlinessRating,
        ambienceRating: body.ambienceRating,
        comment: body.comment,
        isVerifiedVisit: true,
      });

      // Recompute shop aggregate ratings strictly on backend
      const allVisible = await ReviewModel.find({
        shopId: body.shopId,
        isHidden: false,
      }).lean();
      const reviewCount = allVisible.length;
      const avgRating =
        reviewCount > 0
          ? Number(
              (allVisible.reduce((sum, r) => sum + r.overallRating, 0) / reviewCount).toFixed(1)
            )
          : 0;

      await ShopModel.updateOne(
        { _id: body.shopId },
        { $set: { avgRating, reviewCount } }
      );

      sendSuccess(res, 201, 'Thank you! Verified-visit review submitted', {
        review,
        avgRating,
        reviewCount,
      });
    } catch (error) {
      next(error);
    }
  }
);

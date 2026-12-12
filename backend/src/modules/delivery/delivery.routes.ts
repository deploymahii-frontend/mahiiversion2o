import { Router } from 'express';
import { z } from 'zod';
import { OrderStatus, UserRole } from '@mahii/shared';
import {
  DeliveryAssignmentModel,
  DeliveryPartnerModel,
  isDatabaseConnected,
  OrderModel,
  UserModel,
} from '@mahii/database';
import { AuthenticatedRequest, requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const deliveryRouter = Router();

const updateProfileSchema = z.object({
  city: z.string().trim().min(2).max(80).optional(),
  vehicleType: z.enum(['bike', 'scooter', 'cycle']).optional(),
  vehicleNumber: z.string().trim().max(24).optional(),
  isOnline: z.boolean().optional(),
});

const assignmentActionSchema = z.object({
  status: z.enum(['accepted', 'picked_up', 'delivered', 'rejected']),
});

deliveryRouter.use(
  requireAuth,
  requireRole(UserRole.DELIVERY_PARTNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
);

/**
 * GET /api/v1/delivery/profile
 */
deliveryRouter.get('/profile', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    let partner = await DeliveryPartnerModel.findOne({ userId: req.auth!.userId }).lean();
    if (!partner) {
      const user = await UserModel.findById(req.auth!.userId).lean<{ city?: string }>();
      partner = await DeliveryPartnerModel.create({
        userId: req.auth!.userId,
        city: user?.city || 'Kolhapur',
      });
    }

    const assignments = await DeliveryAssignmentModel.find({
      deliveryPartnerId: req.auth!.userId,
    })
      .populate('orderId', 'orderNumber totalPaise orderStatus items')
      .populate('shopId', 'name address phone')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    sendSuccess(res, 200, 'Delivery partner profile & assignments fetched', {
      partner,
      assignments,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/delivery/profile
 */
deliveryRouter.patch(
  '/profile',
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const partner = await DeliveryPartnerModel.findOneAndUpdate(
        { userId: req.auth!.userId },
        { $set: req.body },
        { new: true, upsert: true }
      );

      sendSuccess(res, 200, 'Delivery partner profile updated', { partner });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /api/v1/delivery/assignments/:assignmentId
 */
deliveryRouter.patch(
  '/assignments/:assignmentId',
  validateBody(assignmentActionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const assignment = await DeliveryAssignmentModel.findOne({
        _id: req.params.assignmentId,
        deliveryPartnerId: req.auth!.userId,
      });
      if (!assignment) {
        sendError(res, 404, 'Delivery assignment not found', 'ASSIGNMENT_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof assignmentActionSchema>;
      assignment.status = body.status;

      if (body.status === 'picked_up') {
        assignment.pickedUpAt = new Date();
        await OrderModel.updateOne(
          { _id: assignment.orderId },
          { $set: { orderStatus: OrderStatus.OUT_FOR_DELIVERY } }
        );
      } else if (body.status === 'delivered') {
        assignment.deliveredAt = new Date();
        await Promise.all([
          OrderModel.updateOne(
            { _id: assignment.orderId },
            { $set: { orderStatus: OrderStatus.DELIVERED, paymentStatus: 'paid' } }
          ),
          DeliveryPartnerModel.updateOne(
            { userId: req.auth!.userId },
            {
              $inc: {
                totalDeliveries: 1,
                totalEarningsPaise: assignment.earningPaise,
              },
            }
          ),
        ]);
      }

      await assignment.save();
      sendSuccess(res, 200, `Delivery assignment updated to ${body.status}`, { assignment });
    } catch (error) {
      next(error);
    }
  }
);

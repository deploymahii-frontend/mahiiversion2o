import { Router } from 'express';
import { z } from 'zod';
import { normalizeIndianPhone } from '@mahii/shared';
import { AddressModel, isDatabaseConnected } from '@mahii/database';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';

export const usersRouter = Router();

const addressSchema = z.object({
  label: z.enum(['Home', 'Hostel', 'Work', 'Other']).default('Home'),
  recipientName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10),
  line1: z.string().trim().min(4).max(200),
  landmark: z.string().trim().max(120).optional(),
  area: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code'),
  isDefault: z.boolean().optional().default(false),
});

usersRouter.use(requireAuth);

usersRouter.get('/addresses', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', { addresses: [] });
      return;
    }

    const addresses = await AddressModel.find({ userId: req.auth!.userId })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();
    sendSuccess(res, 200, 'Saved addresses fetched', { addresses });
  } catch (error) {
    next(error);
  }
});

usersRouter.post(
  '/addresses',
  validateBody(addressSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof addressSchema>;
      const normalizedPhone = normalizeIndianPhone(body.phone);
      if (!normalizedPhone) {
        sendError(res, 400, 'Enter a valid 10-digit Indian mobile number (+91)', 'INVALID_PHONE');
        return;
      }

      if (body.isDefault) {
        await AddressModel.updateMany(
          { userId: req.auth!.userId },
          { $set: { isDefault: false } }
        );
      }

      const address = await AddressModel.create({
        ...body,
        phone: normalizedPhone,
        userId: req.auth!.userId,
      });

      sendSuccess(res, 201, 'Delivery address saved', { address });
    } catch (error) {
      next(error);
    }
  }
);

usersRouter.delete('/addresses/:addressId', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    await AddressModel.deleteOne({
      _id: req.params.addressId,
      userId: req.auth!.userId,
    });
    sendSuccess(res, 200, 'Address removed');
  } catch (error) {
    next(error);
  }
});

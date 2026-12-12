import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  BookingApprovalMode,
  BookingStatus,
  BusinessCategory,
  ShopVerificationStatus,
  normalizeIndianPhone,
} from '@mahii/shared';
import {
  DineInSessionModel,
  HotelBookingModel,
  HotelSettingsModel,
  isDatabaseConnected,
  type IHotelSettings,
  type IShop,
  OrderModel,
  ShopModel,
} from '@mahii/database';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { sendError, sendSuccess } from '../../utils/response';
import { computeSlotAvailability } from './availability.service';

export const bookingsRouter = Router();

const createBookingSchema = z.object({
  shopId: z.string().min(10),
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(10),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  timeSlot: z.string().trim().min(3).max(40),
  guestCount: z.coerce.number().int().min(1).max(50),
  specialRequest: z.string().trim().max(400).optional(),
  joinWaitlistIfFull: z.boolean().optional().default(false),
});

function makeBookingRef(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomInt(100000, 999999);
  return `MHI-${year}-${code}`;
}

bookingsRouter.use(requireAuth);

/**
 * POST /api/v1/bookings
 * Customer submits a table reservation request.
 */
bookingsRouter.post('/', validateBody(createBookingSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const body = req.body as z.infer<typeof createBookingSchema>;
    const normalizedPhone = normalizeIndianPhone(body.customerPhone);
    if (!normalizedPhone) {
      sendError(res, 400, 'Enter a valid 10-digit Indian mobile number (+91)', 'INVALID_PHONE');
      return;
    }

    const shop = await ShopModel.findOne({
      _id: body.shopId,
      verificationStatus: ShopVerificationStatus.APPROVED,
      deletedAt: null,
    }).lean<IShop>();

    if (!shop) {
      sendError(res, 404, 'Approved hotel not found', 'SHOP_NOT_FOUND');
      return;
    }

    if (shop.category === BusinessCategory.HOTEL && !shop.isHotelActive) {
      sendError(res, 400, 'Hotel table bookings are not currently active', 'HOTEL_NOT_ACTIVE');
      return;
    }

    const settings = await HotelSettingsModel.findOne({ shopId: shop._id }).lean<IHotelSettings>();
    const maxGuests = settings?.maxGuestsPerBooking ?? 12;
    if (body.guestCount > maxGuests) {
      sendError(
        res,
        400,
        `Maximum ${maxGuests} guests allowed per online booking`,
        'MAX_GUESTS_EXCEEDED'
      );
      return;
    }

    const availability = await computeSlotAvailability(
      shop._id,
      body.bookingDate,
      body.timeSlot,
      body.guestCount
    );

    if (availability.isClosedDate) {
      sendError(res, 409, 'Hotel is closed on the selected date', 'DATE_CLOSED');
      return;
    }

    let status = BookingStatus.PENDING;
    let assignedTableId: string | null = null;
    let assignedTableNumber: string | undefined;

    if (!availability.canAccommodate) {
      if (body.joinWaitlistIfFull) {
        status = BookingStatus.WAITLISTED;
      } else {
        sendError(
          res,
          409,
          'No suitable table is available for this date and time slot. Choose another slot or join the waitlist.',
          'SLOT_FULL',
          { availableSeats: availability.availableSeats }
        );
        return;
      }
    } else if (settings?.approvalMode === BookingApprovalMode.AUTOMATIC) {
      const bestFitTable = availability.suitableTables[0];
      status = BookingStatus.APPROVED;
      if (bestFitTable) {
        assignedTableId = bestFitTable._id;
        assignedTableNumber = bestFitTable.tableNumber;
      }
    }

    const booking = await HotelBookingModel.create({
      bookingRef: makeBookingRef(),
      shopId: shop._id,
      customerId: req.auth!.userId,
      customerName: body.customerName,
      customerPhone: normalizedPhone,
      bookingDate: body.bookingDate,
      timeSlot: body.timeSlot,
      guestCount: body.guestCount,
      specialRequest: body.specialRequest,
      status,
      assignedTableId,
      assignedTableNumber,
    });

    sendSuccess(
      res,
      201,
      status === BookingStatus.APPROVED
        ? 'Table booking confirmed automatically!'
        : status === BookingStatus.WAITLISTED
          ? 'Added to waitlist for selected time slot'
          : 'Booking request submitted (Pending Hotel Approval)',
      { booking, availability }
    );
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/bookings/my
 * Lists customer's own bookings, active dine-in sessions, and recent dine-in orders.
 */
bookingsRouter.get('/my', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable', { bookings: [], sessions: [], orders: [] });
      return;
    }

    const [bookings, sessions, orders] = await Promise.all([
      HotelBookingModel.find({ customerId: req.auth!.userId })
        .populate('shopId', 'name slug address phone')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      DineInSessionModel.find({ customerId: req.auth!.userId, status: 'active' })
        .populate('shopId', 'name slug')
        .lean(),
      OrderModel.find({ customerId: req.auth!.userId })
        .populate('shopId', 'name slug')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    sendSuccess(res, 200, 'Customer bookings & dine-in sessions fetched', {
      bookings,
      sessions,
      orders,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/bookings/:bookingId/cancel
 */
bookingsRouter.patch('/:bookingId/cancel', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const booking = await HotelBookingModel.findOne({
      _id: req.params.bookingId,
      customerId: req.auth!.userId,
    });
    if (!booking) {
      sendError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND');
      return;
    }

    if ([BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(booking.status)) {
      sendError(res, 400, 'Checked-in or completed bookings cannot be cancelled', 'INVALID_STATE');
      return;
    }

    booking.status = BookingStatus.CANCELLED;
    booking.assignedTableId = null;
    booking.assignedTableNumber = undefined;
    await booking.save();

    sendSuccess(res, 200, 'Booking cancelled', { booking });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/bookings/:bookingId/accept-suggestion
 */
bookingsRouter.patch('/:bookingId/accept-suggestion', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const booking = await HotelBookingModel.findOne({
      _id: req.params.bookingId,
      customerId: req.auth!.userId,
    });
    if (!booking || !booking.suggestedTimeSlot) {
      sendError(res, 404, 'No suggested time slot found for this booking', 'SUGGESTION_NOT_FOUND');
      return;
    }

    const availability = await computeSlotAvailability(
      booking.shopId,
      booking.bookingDate,
      booking.suggestedTimeSlot,
      booking.guestCount,
      String(booking._id)
    );
    if (!availability.canAccommodate) {
      sendError(res, 409, 'Suggested time slot is no longer available', 'SLOT_FULL');
      return;
    }

    booking.timeSlot = booking.suggestedTimeSlot;
    booking.suggestedTimeSlot = undefined;
    booking.status = BookingStatus.APPROVED;
    if (availability.suitableTables[0]) {
      booking.assignedTableId = availability.suitableTables[0]._id as any;
      booking.assignedTableNumber = availability.suitableTables[0].tableNumber;
    }
    await booking.save();

    sendSuccess(res, 200, 'Suggested time slot accepted & confirmed', { booking });
  } catch (error) {
    next(error);
  }
});

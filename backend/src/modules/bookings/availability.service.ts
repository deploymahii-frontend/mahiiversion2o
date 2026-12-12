import mongoose from 'mongoose';
import { BookingStatus } from '@mahii/shared';
import {
  DineInSessionModel,
  HotelBookingModel,
  HotelSettingsModel,
  HotelTableModel,
  type IHotelSettings,
  type IHotelTable,
} from '@mahii/database';

export interface SlotAvailabilityResult {
  totalSeats: number;
  reservedSeats: number;
  availableSeats: number;
  isClosedDate: boolean;
  suitableTables: Array<{
    _id: string;
    tableNumber: string;
    capacity: number;
    tableType: string;
  }>;
  canAccommodate: boolean;
}

export async function computeSlotAvailability(
  shopId: mongoose.Types.ObjectId | string,
  bookingDate: string,
  timeSlot: string,
  guestCount: number,
  excludeBookingId?: string
): Promise<SlotAvailabilityResult> {
  const [settings, allTables, overlappingBookings, activeSessions] = await Promise.all([
    HotelSettingsModel.findOne({ shopId }).lean<IHotelSettings>(),
    HotelTableModel.find({ shopId, isAvailable: true }).sort({ capacity: 1, tableNumber: 1 }).lean<IHotelTable[]>(),
    HotelBookingModel.find({
      shopId,
      bookingDate,
      timeSlot,
      status: { $in: [BookingStatus.APPROVED, BookingStatus.CHECKED_IN] },
      ...(excludeBookingId ? { _id: { $ne: excludeBookingId } } : {}),
    }).lean(),
    DineInSessionModel.find({ shopId, status: 'active' }).lean(),
  ]);

  const isClosedDate = Boolean(settings?.closedDates?.includes(bookingDate));

  const tableCapacitySum = allTables.reduce((sum, t) => sum + t.capacity, 0);
  const totalSeats = tableCapacitySum > 0 ? tableCapacitySum : settings?.totalCapacity ?? 0;

  if (isClosedDate) {
    return {
      totalSeats,
      reservedSeats: totalSeats,
      availableSeats: 0,
      isClosedDate: true,
      suitableTables: [],
      canAccommodate: false,
    };
  }

  const bookedTableIds = new Set<string>(
    overlappingBookings
      .map((b) => (b.assignedTableId ? String(b.assignedTableId) : ''))
      .filter(Boolean)
  );

  // Include currently occupied tables if checking today's date in IST
  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date()
  );
  if (bookingDate === todayIST) {
    for (const session of activeSessions) {
      bookedTableIds.add(String(session.tableId));
    }
  }

  const reservedSeats = overlappingBookings.reduce((sum, b) => sum + (b.guestCount || 0), 0);
  const availableSeats = Math.max(0, totalSeats - reservedSeats);

  const suitableTables = allTables
    .filter((t) => t.capacity >= guestCount && !bookedTableIds.has(String(t._id)))
    .map((t) => ({
      _id: String(t._id),
      tableNumber: t.tableNumber,
      capacity: t.capacity,
      tableType: t.tableType,
    }));

  const canAccommodate =
    availableSeats >= guestCount && (allTables.length === 0 || suitableTables.length > 0);

  return {
    totalSeats,
    reservedSeats,
    availableSeats,
    isClosedDate: false,
    suitableTables,
    canAccommodate,
  };
}

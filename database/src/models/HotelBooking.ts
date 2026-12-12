import mongoose, { Document, Schema } from 'mongoose';
import { BookingStatus } from '@mahii/shared';

export interface IHotelBooking extends Document {
  bookingRef: string;
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  customerName: string;
  customerPhone: string;
  bookingDate: string; // YYYY-MM-DD
  timeSlot: string;
  guestCount: number;
  specialRequest?: string;
  status: BookingStatus;
  assignedTableId?: mongoose.Types.ObjectId | null;
  assignedTableNumber?: string;
  suggestedTimeSlot?: string;
  rejectionReason?: string;
  checkedInAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const hotelBookingSchema = new Schema<IHotelBooking>(
  {
    bookingRef: { type: String, required: true, unique: true, uppercase: true, trim: true },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    customerPhone: { type: String, required: true, trim: true },
    bookingDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    timeSlot: { type: String, required: true, trim: true, index: true },
    guestCount: { type: Number, required: true, min: 1, max: 50, validate: Number.isInteger },
    specialRequest: { type: String, trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: Object.values(BookingStatus),
      default: BookingStatus.PENDING,
      required: true,
      index: true,
    },
    assignedTableId: { type: Schema.Types.ObjectId, ref: 'HotelTable', default: null },
    assignedTableNumber: { type: String, trim: true, uppercase: true },
    suggestedTimeSlot: { type: String, trim: true },
    rejectionReason: { type: String, trim: true, maxlength: 300 },
    checkedInAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

hotelBookingSchema.index({ shopId: 1, bookingDate: 1, timeSlot: 1, status: 1 });

export const HotelBookingModel =
  mongoose.models.HotelBooking ||
  mongoose.model<IHotelBooking>('HotelBooking', hotelBookingSchema);

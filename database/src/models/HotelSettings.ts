import mongoose, { Document, Schema } from 'mongoose';
import { BookingApprovalMode } from '@mahii/shared';

export interface IHotelSettings extends Document {
  shopId: mongoose.Types.ObjectId;
  approvalMode: BookingApprovalMode;
  totalCapacity: number;
  slotDurationMinutes: number;
  bufferMinutes: number;
  cutoffMinutes: number;
  maxGuestsPerBooking: number;
  openingTime: string;
  closingTime: string;
  timeSlots: string[];
  closedDates: string[];
  cancellationPolicy: string;
  createdAt: Date;
  updatedAt: Date;
}

const hotelSettingsSchema = new Schema<IHotelSettings>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, unique: true, index: true },
    approvalMode: {
      type: String,
      enum: Object.values(BookingApprovalMode),
      default: BookingApprovalMode.MANUAL,
      required: true,
    },
    totalCapacity: { type: Number, required: true, min: 1, max: 1000, default: 20 },
    slotDurationMinutes: { type: Number, default: 60, min: 15, max: 240 },
    bufferMinutes: { type: Number, default: 15, min: 0, max: 60 },
    cutoffMinutes: { type: Number, default: 30, min: 0, max: 240 },
    maxGuestsPerBooking: { type: Number, default: 12, min: 1, max: 50 },
    openingTime: { type: String, default: '10:00', trim: true },
    closingTime: { type: String, default: '22:30', trim: true },
    timeSlots: {
      type: [String],
      default: ['12:00 PM', '01:00 PM', '02:00 PM', '07:00 PM', '08:00 PM', '09:00 PM'],
    },
    closedDates: { type: [String], default: [] },
    cancellationPolicy: {
      type: String,
      default: 'Free cancellation up to 1 hour before booking time.',
      maxlength: 300,
    },
  },
  { timestamps: true }
);

export const HotelSettingsModel =
  mongoose.models.HotelSettings ||
  mongoose.model<IHotelSettings>('HotelSettings', hotelSettingsSchema);

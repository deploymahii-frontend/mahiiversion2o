import mongoose, { Document, Schema } from 'mongoose';

export interface IDineInSession extends Document {
  shopId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  tableId: mongoose.Types.ObjectId;
  tableNumber: string;
  customerName: string;
  guestCount: number;
  qrToken: string;
  status: 'active' | 'completed' | 'cancelled';
  startedAt: Date;
  endedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const dineInSessionSchema = new Schema<IDineInSession>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'HotelBooking', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'HotelTable', required: true },
    tableNumber: { type: String, required: true, trim: true, uppercase: true },
    customerName: { type: String, required: true, trim: true },
    guestCount: { type: Number, required: true, min: 1 },
    qrToken: { type: String, required: true, unique: true, trim: true },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
      required: true,
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

// Prevent two overlapping active dine-in sessions on the exact same physical table
dineInSessionSchema.index(
  { tableId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

export const DineInSessionModel =
  mongoose.models.DineInSession ||
  mongoose.model<IDineInSession>('DineInSession', dineInSessionSchema);

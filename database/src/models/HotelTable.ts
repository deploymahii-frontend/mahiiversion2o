import mongoose, { Document, Schema } from 'mongoose';

export interface IHotelTable extends Document {
  shopId: mongoose.Types.ObjectId;
  tableNumber: string;
  capacity: number;
  tableType: 'regular' | 'family' | 'ac' | 'outdoor' | 'cabin';
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const hotelTableSchema = new Schema<IHotelTable>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    tableNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
    capacity: { type: Number, required: true, min: 1, max: 30, validate: Number.isInteger },
    tableType: {
      type: String,
      enum: ['regular', 'family', 'ac', 'outdoor', 'cabin'],
      default: 'regular',
    },
    isAvailable: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

hotelTableSchema.index({ shopId: 1, tableNumber: 1 }, { unique: true });

export const HotelTableModel =
  mongoose.models.HotelTable || mongoose.model<IHotelTable>('HotelTable', hotelTableSchema);

import mongoose, { Document, Schema } from 'mongoose';
import { DietaryType, DineInRequestStatus } from '@mahii/shared';

export interface IDineInRequestItem {
  productId: mongoose.Types.ObjectId;
  nameSnapshot: string;
  dietaryType: DietaryType;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface IDineInRequest extends Document {
  requestRef: string;
  trackingToken: string;
  shopId: mongoose.Types.ObjectId;
  customerId?: mongoose.Types.ObjectId | null;
  customerName: string;
  customerPhone?: string;
  tableNumber: string;
  items: IDineInRequestItem[];
  totalDishCount: number;
  totalPaise: number;
  specialRequirements?: string;
  status: DineInRequestStatus;
  rejectionReason?: string;
  approvedAt?: Date;
  completedAt?: Date;
  rejectedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const dineInRequestItemSchema = new Schema<IDineInRequestItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    nameSnapshot: { type: String, required: true, trim: true },
    dietaryType: { type: String, enum: Object.values(DietaryType), required: true },
    unitPricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    quantity: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    lineTotalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { _id: false }
);

const dineInRequestSchema = new Schema<IDineInRequest>(
  {
    requestRef: { type: String, required: true, unique: true, uppercase: true, trim: true },
    trackingToken: { type: String, required: true, trim: true },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    customerPhone: { type: String, trim: true, maxlength: 20 },
    tableNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
    items: {
      type: [dineInRequestItemSchema],
      required: true,
      validate: [(v: IDineInRequestItem[]) => v.length > 0, 'At least one dish is required'],
    },
    totalDishCount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    totalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    specialRequirements: { type: String, trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: Object.values(DineInRequestStatus),
      default: DineInRequestStatus.PENDING_APPROVAL,
      required: true,
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 300 },
    approvedAt: { type: Date },
    completedAt: { type: Date },
    rejectedAt: { type: Date },
  },
  { timestamps: true }
);

dineInRequestSchema.index({ shopId: 1, status: 1, createdAt: -1 });

export const DineInRequestModel =
  mongoose.models.DineInRequest ||
  mongoose.model<IDineInRequest>('DineInRequest', dineInRequestSchema);

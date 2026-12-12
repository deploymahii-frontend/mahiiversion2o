import mongoose, { Document, Schema } from 'mongoose';
import { DietaryType } from '@mahii/shared';

export interface IProduct extends Document {
  shopId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  discountPricePaise?: number;
  imageUrl?: string;
  isAvailable: boolean;
  isSoldOut: boolean;
  prepTimeMinutes: number;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 500 },
    categoryName: { type: String, required: true, trim: true, index: true },
    dietaryType: {
      type: String,
      enum: Object.values(DietaryType),
      default: DietaryType.VEG,
      required: true,
    },
    pricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    discountPricePaise: { type: Number, min: 0, validate: Number.isInteger },
    imageUrl: { type: String },
    isAvailable: { type: Boolean, default: true, index: true },
    isSoldOut: { type: Boolean, default: false },
    prepTimeMinutes: { type: Number, default: 20, min: 1, max: 240 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const ProductModel =
  mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);

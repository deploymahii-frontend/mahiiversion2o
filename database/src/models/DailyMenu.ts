import mongoose, { Document, Schema } from 'mongoose';
import { DietaryType } from '@mahii/shared';

export interface IDailyMenu extends Document {
  shopId: mongoose.Types.ObjectId;
  menuDate: string; // YYYY-MM-DD
  mealSlot: 'breakfast' | 'lunch' | 'dinner';
  title: string;
  items: string[];
  dietaryType: DietaryType;
  pricePaise: number;
  availablePlates: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const dailyMenuSchema = new Schema<IDailyMenu>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    menuDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    mealSlot: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner'],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    items: { type: [String], required: true, default: [] },
    dietaryType: {
      type: String,
      enum: Object.values(DietaryType),
      default: DietaryType.VEG,
    },
    pricePaise: { type: Number, required: true, min: 100, validate: Number.isInteger },
    availablePlates: { type: Number, required: true, min: 0, default: 30, validate: Number.isInteger },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

dailyMenuSchema.index({ shopId: 1, menuDate: 1, mealSlot: 1 }, { unique: true });

export const DailyMenuModel =
  mongoose.models.DailyMenu || mongoose.model<IDailyMenu>('DailyMenu', dailyMenuSchema);

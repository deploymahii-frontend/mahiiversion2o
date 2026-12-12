import mongoose, { Document, Schema } from 'mongoose';
import {
  BusinessCategory,
  FulfillmentType,
  ShopVerificationStatus,
} from '@mahii/shared';

export interface IShop extends Document {
  ownerUserId: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  category: BusinessCategory;
  description?: string;
  phone: string;
  email?: string;
  address: {
    line1: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
  };
  geo: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  fulfillmentModes: FulfillmentType[];
  cuisineTypes: string[];
  facilities: string[];
  priceTier: '₹' | '₹₹' | '₹₹₹';
  operatingHoursSummary: string;
  verificationStatus: ShopVerificationStatus;
  reviewNotes?: string;
  isHotelActive: boolean;
  isOpenNow: boolean;
  isFeatured: boolean;
  avgRating: number;
  reviewCount: number;
  fssaiNumber?: string;
  gstNumber?: string;
  commissionRateBps: number;
  logoUrl?: string;
  coverUrl?: string;
  galleryUrls: string[];
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const shopSchema = new Schema<IShop>(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: Object.values(BusinessCategory),
      required: true,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 600 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: {
      line1: { type: String, required: true, trim: true },
      area: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true, index: true },
      state: { type: String, required: true, trim: true, default: 'Maharashtra' },
      pincode: { type: String, required: true, trim: true },
    },
    geo: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true, default: [74.2433, 16.705] },
    },
    fulfillmentModes: {
      type: [String],
      enum: Object.values(FulfillmentType),
      default: [FulfillmentType.DELIVERY, FulfillmentType.TAKEAWAY],
    },
    cuisineTypes: { type: [String], default: [] },
    facilities: { type: [String], default: [] },
    priceTier: { type: String, enum: ['₹', '₹₹', '₹₹₹'], default: '₹₹' },
    operatingHoursSummary: { type: String, trim: true, default: '10:00 AM - 10:30 PM' },
    verificationStatus: {
      type: String,
      enum: Object.values(ShopVerificationStatus),
      default: ShopVerificationStatus.PENDING_REVIEW,
      required: true,
      index: true,
    },
    reviewNotes: { type: String, trim: true, maxlength: 500 },
    isHotelActive: { type: Boolean, default: false, index: true },
    isOpenNow: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    fssaiNumber: { type: String, trim: true },
    gstNumber: { type: String, trim: true },
    commissionRateBps: { type: Number, default: 0, min: 0, max: 5000 },
    logoUrl: { type: String },
    coverUrl: { type: String },
    galleryUrls: { type: [String], default: [] },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

shopSchema.index({ geo: '2dsphere' });

export const ShopModel = mongoose.models.Shop || mongoose.model<IShop>('Shop', shopSchema);

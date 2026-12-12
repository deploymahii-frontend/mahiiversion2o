import mongoose, { Document, Schema } from 'mongoose';

export interface IHotelAnalyticsEvent extends Document {
  shopId: mongoose.Types.ObjectId;
  eventType: 'profile_view' | 'booking_created' | 'dine_in_order';
  visitorHash: string;
  windowBucket: string; // e.g., YYYY-MM-DD-HH
  dateBucket: string; // e.g., YYYY-MM-DD
  deviceCategory: 'mobile' | 'desktop' | 'tablet';
  createdAt: Date;
}

const hotelAnalyticsEventSchema = new Schema<IHotelAnalyticsEvent>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    eventType: {
      type: String,
      enum: ['profile_view', 'booking_created', 'dine_in_order'],
      required: true,
      index: true,
    },
    visitorHash: { type: String, required: true, trim: true },
    windowBucket: { type: String, required: true, trim: true },
    dateBucket: { type: String, required: true, trim: true },
    deviceCategory: {
      type: String,
      enum: ['mobile', 'desktop', 'tablet'],
      default: 'desktop',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

hotelAnalyticsEventSchema.index({ shopId: 1, eventType: 1, createdAt: -1 });
hotelAnalyticsEventSchema.index({ shopId: 1, visitorHash: 1, windowBucket: 1 });

export const HotelAnalyticsEventModel =
  mongoose.models.HotelAnalyticsEvent ||
  mongoose.model<IHotelAnalyticsEvent>('HotelAnalyticsEvent', hotelAnalyticsEventSchema);

import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId | null;
  orderId?: mongoose.Types.ObjectId | null;
  customerName: string;
  overallRating: number;
  foodRating: number;
  serviceRating: number;
  cleanlinessRating: number;
  ambienceRating: number;
  comment?: string;
  isVerifiedVisit: boolean;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'HotelBooking', default: null },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    overallRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    foodRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    serviceRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    cleanlinessRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    ambienceRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: 600 },
    isVerifiedVisit: { type: Boolean, default: true },
    isHidden: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// One verified review per completed booking
reviewSchema.index(
  { bookingId: 1 },
  { unique: true, partialFilterExpression: { bookingId: { $type: 'objectId' } } }
);
reviewSchema.index({ shopId: 1, isHidden: 1, createdAt: -1 });

export const ReviewModel =
  mongoose.models.Review || mongoose.model<IReview>('Review', reviewSchema);

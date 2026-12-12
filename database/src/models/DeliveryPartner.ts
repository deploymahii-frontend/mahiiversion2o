import mongoose, { Document, Schema } from 'mongoose';

export interface IDeliveryPartner extends Document {
  userId: mongoose.Types.ObjectId;
  city: string;
  vehicleType: 'bike' | 'scooter' | 'cycle';
  vehicleNumber?: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  isOnline: boolean;
  totalDeliveries: number;
  totalEarningsPaise: number;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryPartnerSchema = new Schema<IDeliveryPartner>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    city: { type: String, required: true, trim: true, default: 'Kolhapur' },
    vehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'cycle'],
      default: 'scooter',
    },
    vehicleNumber: { type: String, trim: true, uppercase: true, maxlength: 24 },
    kycStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'verified',
    },
    isOnline: { type: Boolean, default: false, index: true },
    totalDeliveries: { type: Number, default: 0, min: 0 },
    totalEarningsPaise: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  },
  { timestamps: true }
);

export const DeliveryPartnerModel =
  mongoose.models.DeliveryPartner ||
  mongoose.model<IDeliveryPartner>('DeliveryPartner', deliveryPartnerSchema);

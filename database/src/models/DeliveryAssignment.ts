import mongoose, { Document, Schema } from 'mongoose';

export interface IDeliveryAssignment extends Document {
  orderId: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  deliveryPartnerId: mongoose.Types.ObjectId;
  assignedByAdminId: mongoose.Types.ObjectId;
  pickupLabel: string;
  dropLabel: string;
  customerPhone: string;
  deliveryFeePaise: number;
  earningPaise: number;
  status: 'assigned' | 'accepted' | 'picked_up' | 'delivered' | 'rejected';
  pickedUpAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryAssignmentSchema = new Schema<IDeliveryAssignment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    deliveryPartnerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedByAdminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pickupLabel: { type: String, required: true, trim: true },
    dropLabel: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    deliveryFeePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    earningPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    status: {
      type: String,
      enum: ['assigned', 'accepted', 'picked_up', 'delivered', 'rejected'],
      default: 'assigned',
      index: true,
    },
    pickedUpAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

export const DeliveryAssignmentModel =
  mongoose.models.DeliveryAssignment ||
  mongoose.model<IDeliveryAssignment>('DeliveryAssignment', deliveryAssignmentSchema);

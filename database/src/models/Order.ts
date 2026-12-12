import mongoose, { Document, Schema } from 'mongoose';
import { DietaryType, FulfillmentType, OrderStatus } from '@mahii/shared';

export interface IOrderItemSnapshot {
  productId: mongoose.Types.ObjectId;
  nameSnapshot: string;
  dietaryType: DietaryType;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  orderType: FulfillmentType;
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  customerName: string;
  bookingId?: mongoose.Types.ObjectId | null;
  dineInSessionId?: mongoose.Types.ObjectId | null;
  dailyMenuId?: mongoose.Types.ObjectId | null;
  tableId?: mongoose.Types.ObjectId | null;
  tableNumber?: string;
  deliveryAddressSnapshot?: {
    label: string;
    recipientName: string;
    phone: string;
    line1: string;
    area: string;
    city: string;
    pincode: string;
  } | null;
  items: IOrderItemSnapshot[];
  subtotalPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  specialInstructions?: string;
  paymentMethod: 'pay_at_hotel' | 'cod' | 'razorpay';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  orderStatus: OrderStatus;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItemSnapshot>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    nameSnapshot: { type: String, required: true },
    dietaryType: { type: String, enum: Object.values(DietaryType), required: true },
    unitPricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    quantity: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    lineTotalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    orderType: {
      type: String,
      enum: Object.values(FulfillmentType),
      required: true,
      index: true,
    },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    bookingId: { type: Schema.Types.ObjectId, ref: 'HotelBooking', default: null },
    dineInSessionId: { type: Schema.Types.ObjectId, ref: 'DineInSession', default: null },
    dailyMenuId: { type: Schema.Types.ObjectId, ref: 'DailyMenu', default: null },
    tableId: { type: Schema.Types.ObjectId, ref: 'HotelTable', default: null },
    tableNumber: { type: String, trim: true, uppercase: true },
    deliveryAddressSnapshot: { type: Schema.Types.Mixed, default: null },
    items: { type: [orderItemSchema], required: true },
    subtotalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    deliveryFeePaise: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    taxPaise: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    totalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    specialInstructions: { type: String, trim: true, maxlength: 400 },
    paymentMethod: {
      type: String,
      enum: ['pay_at_hotel', 'cod', 'razorpay'],
      default: 'pay_at_hotel',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    orderStatus: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.NEW,
      required: true,
      index: true,
    },
    cancellationReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

orderSchema.index({ shopId: 1, orderType: 1, createdAt: -1 });

export const OrderModel = mongoose.models.Order || mongoose.model<IOrder>('Order', orderSchema);

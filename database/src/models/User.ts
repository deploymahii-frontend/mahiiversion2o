import mongoose, { Document, Schema } from 'mongoose';
import { UserRole } from '@mahii/shared';

export interface IUser extends Document {
  fullName: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  role: UserRole;
  authProviders: ('local' | 'google' | 'phone_otp')[];
  googleId?: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isActive: boolean;
  city?: string;
  lastLoginAt?: Date;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    phone: { type: String, trim: true, sparse: true, unique: true },
    passwordHash: { type: String, select: false },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.CUSTOMER,
      required: true,
      index: true,
    },
    authProviders: {
      type: [String],
      enum: ['local', 'google', 'phone_otp'],
      default: ['local'],
    },
    googleId: { type: String, sparse: true, unique: true },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    city: { type: String, trim: true, maxlength: 80 },
    lastLoginAt: { type: Date },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', userSchema);

import { z } from 'zod';
import { UserRole } from '@mahii/shared';

export const PUBLIC_REGISTER_ROLES = [
  UserRole.CUSTOMER,
  UserRole.BUSINESS_PARTNER,
  UserRole.DELIVERY_PARTNER,
] as const;

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Invalid email format').optional(),
    phone: z.string().trim().min(10, 'Enter a valid 10-digit Indian mobile number').optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password too long'),
    role: z.enum(PUBLIC_REGISTER_ROLES).default(UserRole.CUSTOMER),
    city: z.string().trim().max(80).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or Indian mobile number is required',
    path: ['email'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

export const otpRequestSchema = z.object({
  phone: z.string().trim().min(10, 'Valid Indian mobile number is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;

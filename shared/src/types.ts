export enum UserRole {
  CUSTOMER = 'customer',
  BUSINESS_PARTNER = 'business_partner',
  DELIVERY_PARTNER = 'delivery_partner',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
  SUPPORT_AGENT = 'support_agent',
}

export enum BusinessCategory {
  RESTAURANT = 'restaurant',
  HOTEL = 'hotel',
  MESS = 'mess',
  TIFFIN = 'tiffin',
  STREET_FOOD = 'street_food',
  BAKERY = 'bakery',
  SWEETS = 'sweets',
  CAFE = 'cafe',
  CLOUD_KITCHEN = 'cloud_kitchen',
}

export enum DietaryType {
  VEG = 'veg',
  NON_VEG = 'non_veg',
  JAIN = 'jain',
  VEGAN = 'vegan',
}

export enum ShopVerificationStatus {
  DRAFT = 'draft',
  PENDING_REVIEW = 'pending_review',
  NEEDS_CHANGES = 'needs_changes',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SUSPENDED = 'suspended',
}

export enum BookingStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  WAITLISTED = 'waitlisted',
  CANCELLED = 'cancelled',
  CHECKED_IN = 'checked_in',
  COMPLETED = 'completed',
  NO_SHOW = 'no_show',
  EXPIRED = 'expired',
}

export enum BookingApprovalMode {
  MANUAL = 'manual',
  AUTOMATIC = 'automatic',
}

export enum DineInRequestStatus {
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
}

export enum OrderStatus {
  PENDING_PAYMENT = 'pending_payment',
  NEW = 'new',
  PLACED = 'placed',
  ACCEPTED = 'accepted',
  PREPARING = 'preparing',
  READY = 'ready',
  READY_FOR_PICKUP = 'ready_for_pickup',
  SERVED = 'served',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum FulfillmentType {
  DELIVERY = 'delivery',
  TAKEAWAY = 'takeaway',
  DINE_IN = 'dine_in',
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
  error?: {
    code: string;
    details?: unknown;
  };
}

export interface AuthUserSummary {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  isVerified: boolean;
  city?: string;
  createdAt: string;
}

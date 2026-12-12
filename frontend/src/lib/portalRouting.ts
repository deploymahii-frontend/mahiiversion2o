import { UserRole } from '@mahii/shared';

export function getDefaultPortalPath(role: UserRole): string {
  switch (role) {
    case UserRole.BUSINESS_PARTNER:
      return '/partner';
    case UserRole.DELIVERY_PARTNER:
      return '/delivery';
    case UserRole.ADMIN:
    case UserRole.SUPER_ADMIN:
    case UserRole.SUPPORT_AGENT:
      return '/admin';
    default:
      return '/customer';
  }
}

import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { getDefaultPortalPath } from './portalRouting';

describe('portalRouting', () => {
  it('maps each user role to its designated portal path', () => {
    expect(getDefaultPortalPath(UserRole.CUSTOMER)).toBe('/customer');
    expect(getDefaultPortalPath(UserRole.BUSINESS_PARTNER)).toBe('/partner');
    expect(getDefaultPortalPath(UserRole.DELIVERY_PARTNER)).toBe('/delivery');
    expect(getDefaultPortalPath(UserRole.ADMIN)).toBe('/admin');
    expect(getDefaultPortalPath(UserRole.SUPER_ADMIN)).toBe('/admin');
    expect(getDefaultPortalPath(UserRole.SUPPORT_AGENT)).toBe('/admin');
  });
});

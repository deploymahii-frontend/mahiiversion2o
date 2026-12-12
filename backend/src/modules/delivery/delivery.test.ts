import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Addresses, Delivery & Dispatch RBAC Guards', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('requires authentication for customer addresses and delivery profile', async () => {
    const addrRes = await request(app).get('/api/v1/users/addresses');
    expect(addrRes.status).toBe(401);

    const delRes = await request(app).get('/api/v1/delivery/profile');
    expect(delRes.status).toBe(401);
  });

  it('restricts /api/v1/delivery/profile from customer role', async () => {
    const custToken = signAccessToken('cust-1', UserRole.CUSTOMER);
    const forbidden = await request(app)
      .get('/api/v1/delivery/profile')
      .set('Authorization', `Bearer ${custToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('restricts /api/v1/admin/delivery/queue to admin roles', async () => {
    const delToken = signAccessToken('del-1', UserRole.DELIVERY_PARTNER);
    const forbidden = await request(app)
      .get('/api/v1/admin/delivery/queue')
      .set('Authorization', `Bearer ${delToken}`);
    expect(forbidden.status).toBe(403);
  });
});

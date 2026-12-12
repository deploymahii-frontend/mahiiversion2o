import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Bookings & Dine-in Orders RBAC & Auth Guards', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('requires auth for creating bookings and dine-in orders', async () => {
    const bRes = await request(app).post('/api/v1/bookings').send({});
    expect(bRes.status).toBe(401);

    const oRes = await request(app).post('/api/v1/orders').send({});
    expect(oRes.status).toBe(401);
  });

  it('prevents customers from accessing partner booking and order queues', async () => {
    const customerToken = signAccessToken('cust-1', UserRole.CUSTOMER);

    const bQueue = await request(app)
      .get('/api/v1/partners/shops/507f1f77bcf86cd799439011/bookings')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(bQueue.status).toBe(403);

    const oQueue = await request(app)
      .get('/api/v1/partners/shops/507f1f77bcf86cd799439011/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(oQueue.status).toBe(403);
  });
});

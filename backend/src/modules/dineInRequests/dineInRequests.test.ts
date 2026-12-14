import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Guest Walk-In Dine-In Requests & Partner Approval RBAC', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('validates required guest fields (name, tableNumber, items) on POST /api/v1/dine-in-requests', async () => {
    const res = await request(app).post('/api/v1/dine-in-requests').send({
      shopId: '507f1f77bcf86cd799439011',
      customerName: 'A',
      tableNumber: '',
      items: [],
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error?.code).toBe('VALIDATION_ERROR');
  });

  it('allows unauthenticated guest requests without requiring registration/login', async () => {
    const res = await request(app)
      .post('/api/v1/dine-in-requests')
      .send({
        shopId: '507f1f77bcf86cd799439011',
        customerName: 'Rahul Patil',
        tableNumber: 'T04',
        specialRequirements: 'Less spicy',
        items: [{ productId: '507f1f77bcf86cd799439012', quantity: 2 }],
      });

    // Reaches database availability check instead of returning 401
    expect(res.status).toBe(503);
    expect(res.body.error?.code).toBe('DB_UNAVAILABLE');
  });

  it('protects partner dine-in-request dashboard & approval routes with auth and role guards', async () => {
    const unauth = await request(app).get(
      '/api/v1/partners/shops/507f1f77bcf86cd799439011/dine-in-requests'
    );
    expect(unauth.status).toBe(401);

    const customerToken = signAccessToken('cust-1', UserRole.CUSTOMER);
    const forbiddenList = await request(app)
      .get('/api/v1/partners/shops/507f1f77bcf86cd799439011/dine-in-requests')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbiddenList.status).toBe(403);

    const forbiddenAction = await request(app)
      .patch(
        '/api/v1/partners/shops/507f1f77bcf86cd799439011/dine-in-requests/507f1f77bcf86cd799439099'
      )
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ action: 'approve' });
    expect(forbiddenAction.status).toBe(403);
  });

  it('validates partner dine-in action payload', async () => {
    const partnerToken = signAccessToken('part-1', UserRole.BUSINESS_PARTNER);
    const invalid = await request(app)
      .patch(
        '/api/v1/partners/shops/507f1f77bcf86cd799439011/dine-in-requests/507f1f77bcf86cd799439099'
      )
      .set('Authorization', `Bearer ${partnerToken}`)
      .send({ action: 'unknown_action' });

    expect(invalid.status).toBe(400);
    expect(invalid.body.error?.code).toBe('VALIDATION_ERROR');
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Shops, Partners & Admin RBAC Guards', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('GET /api/v1/shops never fabricates sample shops when DB is disconnected', async () => {
    const res = await request(app).get('/api/v1/shops');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.shops).toEqual([]);
    expect(res.body.data.products).toEqual([]);
  });

  it('blocks unauthenticated requests and customer role from /api/v1/partners/shops', async () => {
    const unauth = await request(app).get('/api/v1/partners/shops');
    expect(unauth.status).toBe(401);

    const customerToken = signAccessToken('cust-1', UserRole.CUSTOMER);
    const forbidden = await request(app)
      .get('/api/v1/partners/shops')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('blocks business_partner from /api/v1/admin/shops and allows admin role', async () => {
    const partnerToken = signAccessToken('part-1', UserRole.BUSINESS_PARTNER);
    const forbidden = await request(app)
      .get('/api/v1/admin/shops')
      .set('Authorization', `Bearer ${partnerToken}`);
    expect(forbidden.status).toBe(403);

    const adminToken = signAccessToken('adm-1', UserRole.ADMIN);
    const allowed = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.actorRole).toBe(UserRole.ADMIN);
  });
});

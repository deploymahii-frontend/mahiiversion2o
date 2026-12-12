import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Reviews & Admin Hotel Analytics Guards', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('requires authentication for submitting reviews', async () => {
    const res = await request(app).post('/api/v1/reviews').send({});
    expect(res.status).toBe(401);
  });

  it('restricts /api/v1/admin/hotels/analytics to admin roles', async () => {
    const custToken = signAccessToken('cust-1', UserRole.CUSTOMER);
    const forbidden = await request(app)
      .get('/api/v1/admin/hotels/analytics')
      .set('Authorization', `Bearer ${custToken}`);
    expect(forbidden.status).toBe(403);

    const adminToken = signAccessToken('adm-1', UserRole.ADMIN);
    const allowed = await request(app)
      .get('/api/v1/admin/hotels/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
  });
});

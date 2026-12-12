import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { InMemoryUserRepository } from './auth.repository';

describe('MAHII.IN API v1 — Health, Auth & RBAC', () => {
  const userRepo = new InMemoryUserRepository();
  const app = createApp({ userRepo });

  beforeEach(() => {
    userRepo.clear();
  });

  it('GET /api/v1/health returns service status and unconfigured integration flags', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('mahii-api');
    expect(res.body.data.timezone).toBe('Asia/Kolkata');
  });

  it('registers a customer with +91 phone normalization and fetches /auth/me', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Aarav Kulkarni',
      email: 'aarav@example.in',
      phone: '9876543210',
      password: 'StrongPassword#2026',
      role: UserRole.CUSTOMER,
      city: 'Pune',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.user.phone).toBe('+919876543210');
    expect(reg.body.data.user.role).toBe(UserRole.CUSTOMER);
    expect(reg.body.data.tokens.accessToken).toBeTruthy();

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.tokens.accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('aarav@example.in');
  });

  it('prevents duplicate email/phone registration with 409 conflict', async () => {
    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Priya Deshmukh',
      email: 'priya@example.in',
      password: 'StrongPassword#2026',
    });

    const dup = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Priya Duplicate',
      email: 'priya@example.in',
      password: 'StrongPassword#2026',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('USER_ALREADY_EXISTS');
  });

  it('rejects self-registration as admin via Zod role allowlist', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Malicious User',
      email: 'admin-attempt@example.in',
      password: 'StrongPassword#2026',
      role: UserRole.ADMIN,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in via normalized Indian phone number and blocks non-admin from /admin/overview', async () => {
    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Rohan Joshi',
      phone: '9822011223',
      password: 'StrongPassword#2026',
      role: UserRole.BUSINESS_PARTNER,
    });

    const login = await request(app).post('/api/v1/auth/login').send({
      identifier: '9822011223',
      password: 'StrongPassword#2026',
    });

    expect(login.status).toBe(200);
    expect(login.body.data.user.role).toBe(UserRole.BUSINESS_PARTNER);

    const adminAttempt = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${login.body.data.tokens.accessToken}`);

    expect(adminAttempt.status).toBe(403);
    expect(adminAttempt.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 503 when SMS OTP provider is unconfigured', async () => {
    const res = await request(app).post('/api/v1/auth/otp/request').send({
      phone: '9876543210',
    });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SMS_PROVIDER_NOT_CONFIGURED');
  });
});

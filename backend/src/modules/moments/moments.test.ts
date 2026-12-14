import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { UserRole } from '@mahii/shared';
import { createApp } from '../../app';
import { signAccessToken } from '../../utils/jwt';
import { InMemoryUserRepository } from '../auth/auth.repository';

describe('Mahii Moment API (Upload, Like, Comment — No Follow)', () => {
  const app = createApp({ userRepo: new InMemoryUserRepository() });

  it('returns an empty moments list publicly when DB is disconnected', async () => {
    const res = await request(app).get('/api/v1/moments');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.moments).toEqual([]);
  });

  it('requires authentication for uploading, liking, and commenting on moments', async () => {
    const postRes = await request(app).post('/api/v1/moments').send({});
    expect(postRes.status).toBe(401);

    const likeRes = await request(app).post('/api/v1/moments/507f1f77bcf86cd799439011/like');
    expect(likeRes.status).toBe(401);

    const commentRes = await request(app)
      .post('/api/v1/moments/507f1f77bcf86cd799439011/comments')
      .send({ text: 'Looks delicious!' });
    expect(commentRes.status).toBe(401);
  });

  it('validates photo format and caption on POST /api/v1/moments for signed-in users', async () => {
    const token = signAccessToken('user-1', UserRole.CUSTOMER);

    const invalidImg = await request(app)
      .post('/api/v1/moments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        imageUrl: 'javascript:alert(1)',
        caption: 'Bad URL test',
      });
    expect(invalidImg.status).toBe(400);
    expect(invalidImg.body.error?.code).toBe('VALIDATION_ERROR');

    const validPayload = await request(app)
      .post('/api/v1/moments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        imageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        caption: 'Hot Misal Pav at Kolhapur!',
        locationTag: 'Kolhapur',
      });
    expect(validPayload.status).toBe(503);
    expect(validPayload.body.error?.code).toBe('DB_UNAVAILABLE');
  });
});

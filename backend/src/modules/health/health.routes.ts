import { Router } from 'express';
import { isDatabaseConnected } from '@mahii/database';
import { env } from '../../config/env';
import { sendSuccess } from '../../utils/response';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  sendSuccess(res, 200, 'MAHII.IN API is operational', {
    service: 'mahii-api',
    version: '0.1.0',
    environment: env.NODE_ENV,
    timezone: 'Asia/Kolkata',
    database: isDatabaseConnected() ? 'connected' : 'not_connected',
    integrations: {
      googleOAuth: Boolean(env.GOOGLE_CLIENT_ID),
      razorpay: Boolean(env.RAZORPAY_KEY_ID),
      smsOtp: env.SMS_PROVIDER !== 'unconfigured' && env.SMS_PROVIDER !== 'mock',
    },
  });
});

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { AuthController } from './auth.controller';
import { UserRepository } from './auth.repository';
import {
  loginSchema,
  otpRequestSchema,
  refreshSchema,
  registerSchema,
} from './auth.schemas';
import { AuthService } from './auth.service';

export function createAuthRouter(userRepo: UserRepository): Router {
  const router = Router();
  const service = new AuthService(userRepo);
  const controller = new AuthController(service);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication attempts. Please try again shortly.',
      error: { code: 'RATE_LIMITED' },
    },
  });

  router.post('/register', authLimiter, validateBody(registerSchema), controller.register);
  router.post('/login', authLimiter, validateBody(loginSchema), controller.login);
  router.post('/refresh', validateBody(refreshSchema), controller.refresh);
  router.post('/otp/request', authLimiter, validateBody(otpRequestSchema), controller.requestOtp);
  router.get('/me', requireAuth, controller.me);

  return router;
}

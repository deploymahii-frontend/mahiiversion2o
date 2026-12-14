import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { globalErrorHandler, notFoundHandler } from './middleware/errorHandler';
import { adminRouter } from './modules/admin/admin.routes';
import {
  createDefaultUserRepository,
  UserRepository,
} from './modules/auth/auth.repository';
import { createAuthRouter } from './modules/auth/auth.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { dineInRequestsRouter } from './modules/dineInRequests/dineInRequests.routes';
import { healthRouter } from './modules/health/health.routes';
import { momentsRouter } from './modules/moments/moments.routes';
import { ordersRouter } from './modules/orders/orders.routes';
import { partnersRouter } from './modules/partners/partners.routes';
import { reviewsRouter } from './modules/reviews/reviews.routes';
import { shopsRouter } from './modules/shops/shops.routes';
import { usersRouter } from './modules/users/users.routes';

export interface CreateAppOptions {
  userRepo?: UserRepository;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const userRepo = options.userRepo ?? createDefaultUserRepository();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '4mb' }));
  app.use(cookieParser());

  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', createAuthRouter(userRepo));
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/shops', shopsRouter);
  app.use('/api/v1/bookings', bookingsRouter);
  app.use('/api/v1/dine-in-requests', dineInRequestsRouter);
  app.use('/api/v1/moments', momentsRouter);
  app.use('/api/v1/orders', ordersRouter);
  app.use('/api/v1/reviews', reviewsRouter);
  app.use('/api/v1/delivery', deliveryRouter);
  app.use('/api/v1/partners', partnersRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';

import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { optionalAuth } from './middleware/auth.js';
import { maintenanceGuard } from './middleware/maintenance.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import flightRoutes from './routes/flightRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import {
  airportRouter,
  airlineRouter,
  aircraftRouter,
  couponRouter,
} from './routes/catalogRoutes.js';
import { reviewRouter, contactRouter, settingsRouter } from './routes/contentRoutes.js';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  if (!env.isProduction) {
    app.use(
      morgan('dev', { stream: { write: (msg) => logger.debug(msg.trim()) } })
    );
  }

  app.get('/api/health', (_req, res) =>
    res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } })
  );

  app.use('/api', apiLimiter);
  app.use('/api', optionalAuth, maintenanceGuard);

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/flights', flightRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/airports', airportRouter);
  app.use('/api/airlines', airlineRouter);
  app.use('/api/aircraft', aircraftRouter);
  app.use('/api/coupons', couponRouter);
  app.use('/api/reviews', reviewRouter);
  app.use('/api/contact', contactRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

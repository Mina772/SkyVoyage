import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let transactionsSupported = false;

export const areTransactionsSupported = () => transactionsSupported;

export const connectDB = async () => {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.mongoUri, {
    autoIndex: !env.isProduction,
  });
  logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

  try {
    const admin = conn.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    transactionsSupported = Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    transactionsSupported = false;
  }
  if (!transactionsSupported) {
    logger.warn('MongoDB transactions unavailable (standalone server) - using atomic fallbacks');
  }
  return conn;
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
};

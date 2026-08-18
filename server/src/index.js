import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { startJobs, stopJobs } from './jobs/index.js';

const start = async () => {
  try {
    await connectDB();

    const app = createApp();
    const server = app.listen(env.port, () => {
      logger.info(`SkyVoyage API listening on port ${env.port} (${env.nodeEnv})`);
    });

    startJobs();

    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      stopJobs();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    process.on('unhandledRejection', (err) => {
      logger.error(`Unhandled rejection: ${err?.message || err}`);
    });
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

start();

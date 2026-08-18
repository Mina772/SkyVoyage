import cron from 'node-cron';
import { expireStaleBookings } from '../services/bookingService.js';
import { Flight } from '../models/Flight.js';
import { Booking } from '../models/Booking.js';
import { logger } from '../utils/logger.js';

const tasks = [];

/** Mark departed/completed flights and completed bookings. */
const updateFlightLifecycle = async () => {
  const now = new Date();
  await Flight.updateMany(
    { status: { $in: ['scheduled', 'boarding', 'delayed'] }, departureTime: { $lte: now } },
    { $set: { status: 'departed' } }
  );
  const landed = await Flight.find({ status: 'departed', arrivalTime: { $lte: now } }).select('_id');
  if (landed.length > 0) {
    const ids = landed.map((f) => f._id);
    await Flight.updateMany({ _id: { $in: ids } }, { $set: { status: 'completed' } });
    await Booking.updateMany(
      { flight: { $in: ids }, status: 'confirmed' },
      { $set: { status: 'completed' } }
    );
  }
};

export const startJobs = () => {
  // Release expired booking holds every minute
  tasks.push(
    cron.schedule('* * * * *', async () => {
      try {
        await expireStaleBookings();
      } catch (err) {
        logger.warn(`expireStaleBookings job failed: ${err.message}`);
      }
    })
  );

  // Flight lifecycle every 5 minutes
  tasks.push(
    cron.schedule('*/5 * * * *', async () => {
      try {
        await updateFlightLifecycle();
      } catch (err) {
        logger.warn(`updateFlightLifecycle job failed: ${err.message}`);
      }
    })
  );

  logger.info('Background jobs scheduled');
};

export const stopJobs = () => {
  tasks.forEach((t) => t.stop());
  tasks.length = 0;
};

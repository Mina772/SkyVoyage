import { Notification } from '../models/Notification.js';
import { logger } from '../utils/logger.js';

export const notify = async ({ userId, type, title, message, link }) => {
  try {
    return await Notification.create({ user: userId, type, title, message, link });
  } catch (err) {
    logger.warn(`Failed to create notification: ${err.message}`);
    return null;
  }
};

export const notifyBookingConfirmed = (booking) =>
  notify({
    userId: booking.user,
    type: 'booking_confirmation',
    title: 'Booking confirmed',
    message: `Your booking ${booking.reference} is confirmed. Have a great trip!`,
    link: `/account/bookings/${booking._id}`,
  });

export const notifyPaymentConfirmed = (booking, amount, currency) =>
  notify({
    userId: booking.user,
    type: 'payment_confirmation',
    title: 'Payment received',
    message: `We received your payment of ${amount} ${currency} for booking ${booking.reference}.`,
    link: `/account/bookings/${booking._id}`,
  });

export const notifyPaymentFailed = (booking) =>
  notify({
    userId: booking.user,
    type: 'payment_failure',
    title: 'Payment failed',
    message: `Your payment for booking ${booking.reference} could not be processed. Please try again.`,
    link: `/account/bookings/${booking._id}`,
  });

export const notifyBookingCancelled = (booking) =>
  notify({
    userId: booking.user,
    type: 'cancellation',
    title: 'Booking cancelled',
    message: `Your booking ${booking.reference} has been cancelled.`,
    link: `/account/bookings/${booking._id}`,
  });

export const notifyRefund = (booking, amount, currency) =>
  notify({
    userId: booking.user,
    type: 'refund',
    title: 'Refund processed',
    message: `A refund of ${amount} ${currency} for booking ${booking.reference} has been processed.`,
    link: `/account/bookings/${booking._id}`,
  });

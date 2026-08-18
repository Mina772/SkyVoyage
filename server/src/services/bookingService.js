import { Booking } from '../models/Booking.js';
import { Flight } from '../models/Flight.js';
import { Payment } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { generateBookingReference } from '../utils/generateRef.js';
import { calculateBookingPrice } from './pricingService.js';
import {
  holdSeats,
  releaseSeats,
  confirmSeats,
  decrementCabinAvailability,
  incrementCabinAvailability,
} from './seatService.js';
import { consumeCoupon } from './couponService.js';
import {
  notifyBookingConfirmed,
  notifyBookingCancelled,
  notifyPaymentConfirmed,
  notifyRefund,
} from './notificationService.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { logger } from '../utils/logger.js';

const round2 = (n) => Math.round(n * 100) / 100;

/** Create a booking (pending payment) with seats held atomically. */
export const createBooking = async ({
  user,
  flightId,
  cabin,
  passengers,
  contactEmail,
  contactPhone,
  extras = [],
  seatIds = [],
  couponCode = null,
}) => {
  const settings = await SystemSettings.getSettings();

  const flight = await Flight.findOne({ _id: flightId, isActive: true });
  if (!flight) throw ApiError.notFound('Flight not found or no longer available');
  if (!['scheduled', 'delayed'].includes(flight.status)) {
    throw ApiError.badRequest('This flight is no longer open for booking');
  }
  if (flight.departureTime <= new Date()) {
    throw ApiError.badRequest('This flight has already departed');
  }
  if (passengers.length > settings.maxPassengersPerBooking) {
    throw ApiError.badRequest(`Maximum ${settings.maxPassengersPerBooking} passengers per booking`);
  }
  if (seatIds.length > 0 && seatIds.length !== passengers.length) {
    throw ApiError.badRequest('Select exactly one seat per passenger, or skip seat selection');
  }

  // Authoritative price
  const { price, normalizedExtras, coupon } = await calculateBookingPrice({
    flight,
    cabin,
    passengerCount: passengers.length,
    extras,
    seatIds,
    couponCode,
    user,
  });

  // Reserve cabin inventory atomically
  await decrementCabinAvailability({ flightId: flight._id, cabin, count: passengers.length });

  let booking;
  try {
    // Generate a unique reference (retry on rare collision)
    let reference;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      reference = generateBookingReference();
      // eslint-disable-next-line no-await-in-loop
      const exists = await Booking.exists({ reference });
      if (!exists) break;
      reference = null;
    }
    if (!reference) throw ApiError.internal('Could not allocate booking reference');

    const holdExpiresAt = new Date(Date.now() + settings.bookingHoldMinutes * 60 * 1000);

    booking = await Booking.create({
      reference,
      user: user._id,
      flight: flight._id,
      cabin,
      passengers,
      contactEmail,
      contactPhone,
      extras: normalizedExtras,
      coupon: coupon?._id || null,
      couponCode: coupon?.code || null,
      price,
      status: 'pending',
      holdExpiresAt,
    });

    // Hold selected seats atomically (rolls back internally on conflict)
    if (seatIds.length > 0) {
      await holdSeats({
        flightId: flight._id,
        seatIds,
        bookingId: booking._id,
        holdMinutes: settings.bookingHoldMinutes,
      });
      // Attach seat assignments to passengers
      const { Seat } = await import('../models/Seat.js');
      const seats = await Seat.find({ _id: { $in: seatIds } }).lean();
      const seatById = new Map(seats.map((s) => [String(s._id), s]));
      booking.passengers.forEach((p, i) => {
        const seat = seatById.get(String(seatIds[i]));
        if (seat) {
          p.seat = seat._id;
          p.seatNumber = seat.seatNumber;
        }
      });
      await booking.save();
    }
  } catch (err) {
    // Roll back inventory on any failure
    await incrementCabinAvailability({ flightId: flight._id, cabin, count: passengers.length });
    if (booking) {
      await Booking.deleteOne({ _id: booking._id });
    }
    throw err;
  }

  return booking;
};

/** Confirm booking after verified payment. Idempotent. */
export const confirmBooking = async ({ bookingId, payment }) => {
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'pending' },
    { $set: { status: 'confirmed', confirmedAt: new Date(), holdExpiresAt: null } },
    { new: true }
  );
  if (!booking) {
    // Already confirmed (idempotent) or not confirmable
    const existing = await Booking.findById(bookingId);
    if (existing?.status === 'confirmed') return existing;
    throw ApiError.conflict('Booking is not in a confirmable state');
  }

  await confirmSeats({ bookingId: booking._id });
  await consumeCoupon(booking.coupon);
  await notifyBookingConfirmed(booking);
  if (payment) {
    await notifyPaymentConfirmed(booking, payment.amount, payment.currency);
  }
  logger.info(`Booking ${booking.reference} confirmed`);
  return booking;
};

/** Cancel a booking, release inventory, compute refund eligibility. */
export const cancelBooking = async ({ booking, reason, byAdmin = false }) => {
  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw ApiError.badRequest(`A ${booking.status} booking cannot be cancelled`);
  }

  const settings = await SystemSettings.getSettings();
  const flight = await Flight.findById(booking.flight);

  if (!byAdmin && flight && flight.departureTime <= new Date()) {
    throw ApiError.badRequest('Bookings cannot be cancelled after departure');
  }

  const wasConfirmed = booking.status === 'confirmed';

  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancellationReason = reason || (byAdmin ? 'Cancelled by support' : 'Cancelled by customer');

  // Refund policy
  if (wasConfirmed) {
    const hoursUntilDeparture = flight
      ? (flight.departureTime.getTime() - Date.now()) / (1000 * 60 * 60)
      : 0;
    let refundAmount = 0;
    if (byAdmin || hoursUntilDeparture >= settings.freeCancellationHours) {
      refundAmount = booking.price.grandTotal;
    } else if (hoursUntilDeparture > 0) {
      refundAmount = round2(
        booking.price.grandTotal * (1 - settings.cancellationFeePercent / 100)
      );
    }
    if (refundAmount > 0) {
      booking.refund = {
        status: 'requested',
        amount: refundAmount,
        requestedAt: new Date(),
        note: byAdmin ? 'Full refund (admin cancellation)' : 'Automatic refund per cancellation policy',
      };
    }
  }

  await booking.save();

  // Release seats + cabin inventory
  if (!booking.seatsReleased) {
    await releaseSeats({ bookingId: booking._id });
    await incrementCabinAvailability({
      flightId: booking.flight,
      cabin: booking.cabin,
      count: booking.passengers.length,
    });
    booking.seatsReleased = true;
    await booking.save();
  }

  await notifyBookingCancelled(booking);
  return booking;
};

/** Mark a refund as completed (after Paymob refund or manual processing). */
export const completeRefund = async ({ booking, amount, note }) => {
  booking.refund = {
    ...(booking.refund?.toObject?.() || booking.refund || {}),
    status: 'completed',
    amount,
    processedAt: new Date(),
    note: note || booking.refund?.note,
  };
  if (booking.status === 'cancelled') booking.status = 'refunded';
  await booking.save();

  const payment = await Payment.findOne({ booking: booking._id, status: 'paid' });
  if (payment) {
    const fullRefund = amount >= payment.amount;
    payment.status = fullRefund ? 'refunded' : 'partially_refunded';
    payment.refundedAmount = amount;
    payment.refundedAt = new Date();
    await payment.save();
  }

  await notifyRefund(booking, amount, booking.price.currency);
  return booking;
};

/** Expire stale pending bookings and free their inventory. */
export const expireStaleBookings = async () => {
  const stale = await Booking.find({ status: 'pending', holdExpiresAt: { $lt: new Date() } });
  let expired = 0;
  for (const booking of stale) {
    booking.status = 'expired';
    // eslint-disable-next-line no-await-in-loop
    await booking.save();
    // eslint-disable-next-line no-await-in-loop
    await releaseSeats({ bookingId: booking._id });
    // eslint-disable-next-line no-await-in-loop
    await incrementCabinAvailability({
      flightId: booking.flight,
      cabin: booking.cabin,
      count: booking.passengers.length,
    });
    booking.seatsReleased = true;
    // eslint-disable-next-line no-await-in-loop
    await booking.save();
    // eslint-disable-next-line no-await-in-loop
    await Payment.updateMany(
      { booking: booking._id, status: { $in: ['pending', 'processing'] } },
      { $set: { status: 'cancelled', failureReason: 'Booking hold expired' } }
    );
    expired += 1;
  }
  if (expired > 0) logger.info(`Expired ${expired} stale pending bookings`);
  return expired;
};

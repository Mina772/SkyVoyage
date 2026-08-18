import { Booking } from '../models/Booking.js';
import { Flight } from '../models/Flight.js';
import { Payment } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { createBooking, cancelBooking, completeRefund } from '../services/bookingService.js';
import { calculateBookingPrice, EXTRAS_CATALOG } from '../services/pricingService.js';
import { recordAudit } from '../middleware/audit.js';
import { ROLE_LEVELS } from '../models/Role.js';

const POPULATE = [
  {
    path: 'flight',
    select:
      'flightNumber airline origin destination departureTime arrivalTime durationMinutes status cabins gate terminal cancellationPolicy',
    populate: [
      { path: 'airline', select: 'name code logoUrl' },
      { path: 'origin', select: 'name iata city country' },
      { path: 'destination', select: 'name iata city country' },
    ],
  },
];

export const getExtrasCatalog = asyncHandler(async (_req, res) => {
  const catalog = Object.entries(EXTRAS_CATALOG).map(([type, def]) => ({ type, ...def }));
  return ok(res, catalog);
});

export const quote = asyncHandler(async (req, res) => {
  const { flightId, cabin, passengerCount, seatIds, extras, couponCode } = req.body;
  const flight = await Flight.findOne({ _id: flightId, isActive: true });
  if (!flight) throw ApiError.notFound('Flight not found');

  const { price, normalizedExtras } = await calculateBookingPrice({
    flight,
    cabin,
    passengerCount,
    extras,
    seatIds,
    couponCode: couponCode || null,
    user: req.user || null,
  });
  return ok(res, { price, extras: normalizedExtras });
});

export const create = asyncHandler(async (req, res) => {
  const booking = await createBooking({
    user: req.user,
    flightId: req.body.flightId,
    cabin: req.body.cabin,
    passengers: req.body.passengers,
    contactEmail: req.body.contactEmail,
    contactPhone: req.body.contactPhone,
    extras: req.body.extras,
    seatIds: req.body.seatIds,
    couponCode: req.body.couponCode || null,
  });
  await recordAudit({ req, action: 'booking.create', entityType: 'Booking', entityId: booking._id });
  return created(res, await booking.populate(POPULATE));
});

export const listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.upcoming === 'true') {
    const flights = await Flight.find({ departureTime: { $gt: new Date() } }).select('_id');
    filter.flight = { $in: flights.map((f) => f._id) };
    filter.status = { $in: ['pending', 'confirmed'] };
  }

  const [items, total] = await Promise.all([
    Booking.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

const canAccessBooking = (user, booking) =>
  booking.user.equals(user._id) || (ROLE_LEVELS[user.role] || 0) >= ROLE_LEVELS.support;

export const getById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(POPULATE);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!canAccessBooking(req.user, booking)) throw ApiError.forbidden();

  const payments = await Payment.find({ booking: booking._id })
    .select('-rawCallback')
    .sort({ createdAt: -1 });
  return ok(res, { booking, payments });
});

export const cancel = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');

  const isStaff = (ROLE_LEVELS[req.user.role] || 0) >= ROLE_LEVELS.support;
  if (!booking.user.equals(req.user._id) && !isStaff) throw ApiError.forbidden();

  const updated = await cancelBooking({
    booking,
    reason: req.body?.reason,
    byAdmin: isStaff && !booking.user.equals(req.user._id),
  });
  await recordAudit({ req, action: 'booking.cancel', entityType: 'Booking', entityId: booking._id });
  return ok(res, await updated.populate(POPULATE));
});

// ---------- Admin ----------
export const adminList = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.user) filter.user = req.query.user;
  if (req.query.flight) filter.flight = req.query.flight;
  if (req.query.q) filter.reference = { $regex: String(req.query.q).toUpperCase(), $options: 'i' };
  if (req.query.refundStatus) filter['refund.status'] = req.query.refundStatus;

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate(POPULATE)
      .populate('user', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const adminGetById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate(POPULATE)
    .populate('user', 'firstName lastName email phone');
  if (!booking) throw ApiError.notFound('Booking not found');
  const payments = await Payment.find({ booking: booking._id }).select('-rawCallback');
  const { AuditLog } = await import('../models/AuditLog.js');
  const auditTrail = await AuditLog.find({ entityType: 'Booking', entityId: String(booking._id) })
    .sort({ createdAt: -1 })
    .limit(50);
  return ok(res, { booking, payments, auditTrail });
});

export const adminConfirm = asyncHandler(async (req, res) => {
  const { confirmBooking } = await import('../services/bookingService.js');
  const booking = await confirmBooking({ bookingId: req.params.id, payment: null });
  await recordAudit({
    req,
    action: 'booking.admin_confirm',
    entityType: 'Booking',
    entityId: booking._id,
  });
  return ok(res, booking);
});

export const adminRefund = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!['cancelled', 'confirmed', 'refunded'].includes(booking.status)) {
    throw ApiError.badRequest('Refunds can only be processed for confirmed or cancelled bookings');
  }
  const amount = Math.min(req.body.amount, booking.price.grandTotal);

  // Attempt provider refund when a paid Paymob transaction exists
  const payment = await Payment.findOne({ booking: booking._id, status: 'paid' });
  if (payment?.paymobTransactionId) {
    const { env } = await import('../config/env.js');
    if (env.paymob.enabled) {
      const { refundTransaction } = await import('../services/paymobService.js');
      try {
        await refundTransaction({
          transactionId: payment.paymobTransactionId,
          amountCents: Math.round(amount * 100),
        });
      } catch (err) {
        throw ApiError.badRequest(`Paymob refund failed: ${err.message}`);
      }
    }
  }

  const updated = await completeRefund({ booking, amount, note: req.body.note });
  await recordAudit({
    req,
    action: 'booking.refund',
    entityType: 'Booking',
    entityId: booking._id,
    details: { amount },
  });
  return ok(res, updated);
});

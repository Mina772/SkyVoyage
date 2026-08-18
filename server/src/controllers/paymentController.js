import crypto from 'node:crypto';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import {
  createCheckoutSession,
  verifyWebhookHmac,
  verifyRedirectHmac,
  fetchTransaction,
} from '../services/paymobService.js';
import { confirmBooking } from '../services/bookingService.js';
import { notifyPaymentFailed } from '../services/notificationService.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { env } from '../config/env.js';
import { recordAudit } from '../middleware/audit.js';
import { logger } from '../utils/logger.js';

/**
 * POST /api/payments/checkout - create a Paymob checkout session for a pending booking.
 * Idempotent per booking: reuses an in-flight session when one already exists.
 */
export const createCheckout = asyncHandler(async (req, res) => {
  const settings = await SystemSettings.getSettings();
  if (!settings.paymentsEnabled) {
    throw new ApiError(503, 'Payments are temporarily disabled');
  }

  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!booking.user.equals(req.user._id)) throw ApiError.forbidden();
  if (booking.status === 'confirmed') throw ApiError.conflict('Booking is already paid');
  if (booking.status !== 'pending') {
    throw ApiError.badRequest(`Cannot pay for a ${booking.status} booking`);
  }
  if (booking.holdExpiresAt && booking.holdExpiresAt < new Date()) {
    throw ApiError.badRequest('This booking hold has expired. Please start a new booking.');
  }

  // Prevent duplicate concurrent payment sessions (idempotency)
  const idempotencyKey = crypto
    .createHash('sha256')
    .update(`${booking._id}:${booking.price.grandTotal}`)
    .digest('hex');

  let payment = await Payment.findOne({
    booking: booking._id,
    status: { $in: ['pending', 'processing'] },
    idempotencyKey,
    paymentKeyIssuedAt: { $gte: new Date(Date.now() - 50 * 60 * 1000) }, // key still valid
  });

  if (!payment) {
    payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.price.grandTotal,
      currency: env.paymob.currency,
      status: 'pending',
      idempotencyKey: `${idempotencyKey}:${Date.now()}`,
    });
  }

  const session = await createCheckoutSession({ booking, user: req.user, payment });

  payment.paymobOrderId = session.paymobOrderId;
  payment.paymentKeyIssuedAt = new Date();
  payment.status = 'processing';
  await payment.save();

  await recordAudit({
    req,
    action: 'payment.checkout_created',
    entityType: 'Payment',
    entityId: payment._id,
    details: { booking: booking.reference, amount: payment.amount },
  });

  return ok(res, {
    paymentId: payment._id,
    iframeUrl: session.iframeUrl,
    amount: payment.amount,
    currency: session.currency,
    expiresAt: booking.holdExpiresAt,
  });
});

/** Shared processing for verified Paymob transaction results. Idempotent. */
const processTransactionResult = async (txn) => {
  const orderId = String(txn.order?.id ?? txn.order);
  const transactionId = String(txn.id);
  const success = txn.success === true || txn.success === 'true';

  const payment = await Payment.findOne({ paymobOrderId: orderId });
  if (!payment) {
    logger.warn(`Paymob callback for unknown order ${orderId}`);
    return null;
  }

  // Idempotency: skip if this transaction was already processed
  if (payment.paymobTransactionId === transactionId && ['paid', 'failed'].includes(payment.status)) {
    return payment;
  }

  const booking = await Booking.findById(payment.booking);
  if (!booking) return null;

  if (success) {
    // Verify amount matches the server-side total (defense against tampering)
    const expectedCents = Math.round(booking.price.grandTotal * 100);
    const paidCents = Number(txn.amount_cents);
    if (paidCents !== expectedCents) {
      logger.error(
        `Paymob amount mismatch for booking ${booking.reference}: expected ${expectedCents}, got ${paidCents}`
      );
      payment.status = 'failed';
      payment.failedAt = new Date();
      payment.failureReason = 'Amount mismatch detected';
      payment.paymobTransactionId = transactionId;
      await payment.save();
      return payment;
    }

    payment.status = 'paid';
    payment.paidAt = new Date();
    payment.paymobTransactionId = transactionId;
    payment.cardBrand = txn.source_data?.sub_type || undefined;
    payment.cardLast4 = txn.source_data?.pan?.slice(-4) || undefined;
    payment.rawCallback = txn;
    await payment.save();

    await confirmBooking({ bookingId: booking._id, payment });
    logger.info(`Payment ${payment._id} verified and booking ${booking.reference} confirmed`);
  } else {
    payment.status = 'failed';
    payment.failedAt = new Date();
    payment.failureReason = txn.data?.message || 'Payment was declined or cancelled';
    payment.paymobTransactionId = transactionId;
    payment.rawCallback = txn;
    await payment.save();
    await notifyPaymentFailed(booking);
  }
  return payment;
};

/**
 * POST /api/payments/webhook/paymob - server-to-server transaction webhook.
 * Verified via HMAC-SHA512. This is the authoritative confirmation channel.
 */
export const paymobWebhook = asyncHandler(async (req, res) => {
  const txn = req.body?.obj;
  const hmac = req.query?.hmac || req.body?.hmac;

  if (!txn) return res.status(400).json({ success: false, error: { message: 'Missing payload' } });

  if (!verifyWebhookHmac(txn, hmac)) {
    logger.warn('Paymob webhook HMAC verification failed');
    return res.status(401).json({ success: false, error: { message: 'Invalid HMAC signature' } });
  }

  await processTransactionResult(txn);
  return res.status(200).json({ success: true });
});

/**
 * GET /api/payments/verify - called by the client after returning from the
 * Paymob redirect. Verifies the redirect HMAC and then double-checks the
 * transaction server-side with Paymob before trusting anything.
 */
export const verifyReturn = asyncHandler(async (req, res) => {
  const query = req.query;
  const transactionId = query.id;
  const orderId = query.order;

  if (!transactionId || !orderId) throw ApiError.badRequest('Missing transaction parameters');

  const payment = await Payment.findOne({ paymobOrderId: String(orderId) });
  if (!payment) throw ApiError.notFound('Payment session not found');
  if (!payment.user.equals(req.user._id)) throw ApiError.forbidden();

  // 1) HMAC check on redirect params
  const hmacValid = verifyRedirectHmac(query);

  // 2) Authoritative server-to-server inquiry
  const txn = await fetchTransaction(transactionId);

  if (txn && String(txn.order?.id) === String(orderId)) {
    await processTransactionResult(txn);
  } else if (hmacValid) {
    // Fall back to verified redirect params shaped like a transaction object
    await processTransactionResult({
      id: transactionId,
      order: { id: orderId },
      success: query.success === 'true',
      amount_cents: query.amount_cents,
      source_data: { sub_type: query.source_data_sub_type, pan: query.source_data_pan },
    });
  } else {
    throw ApiError.badRequest('Payment could not be verified');
  }

  const refreshed = await Payment.findById(payment._id).select('-rawCallback');
  const booking = await Booking.findById(payment.booking).select('reference status');
  return ok(res, { payment: refreshed, booking });
});

/** GET /api/payments/:id/status - poll payment status (webhook may confirm first). */
export const getStatus = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id).select('-rawCallback');
  if (!payment) throw ApiError.notFound('Payment not found');
  if (!payment.user.equals(req.user._id)) throw ApiError.forbidden();
  const booking = await Booking.findById(payment.booking).select('reference status');
  return ok(res, { payment, booking });
});

// ---------- Admin ----------
export const adminList = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.user) filter.user = req.query.user;

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .select('-rawCallback')
      .populate('user', 'firstName lastName email')
      .populate('booking', 'reference status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

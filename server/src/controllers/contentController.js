import { Review } from '../models/Review.js';
import { Booking } from '../models/Booking.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { recordAudit } from '../middleware/audit.js';
import { invalidateMaintenanceCache } from '../middleware/maintenance.js';

// ============ REVIEWS ============
export const listPublicReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 9 });
  const filter = { status: 'approved' };
  if (req.query.airline) filter.airline = req.query.airline;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'firstName lastName')
      .populate('airline', 'name code logoUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, title, comment } = req.body;

  const booking = await Booking.findOne({ _id: bookingId, user: req.user._id }).populate(
    'flight',
    'airline departureTime'
  );
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!['confirmed', 'completed'].includes(booking.status)) {
    throw ApiError.badRequest('Only confirmed or completed bookings can be reviewed');
  }
  if (booking.flight?.departureTime > new Date()) {
    throw ApiError.badRequest('You can review this trip after the flight departs');
  }

  const settings = await SystemSettings.getSettings();
  const review = await Review.create({
    user: req.user._id,
    booking: booking._id,
    airline: booking.flight?.airline,
    flight: booking.flight?._id,
    rating,
    title,
    comment,
    status: settings.autoApproveReviews ? 'approved' : 'pending',
  });
  return created(res, review);
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('airline', 'name code')
    .sort({ createdAt: -1 });
  return ok(res, reviews);
});

// Admin moderation
export const adminListReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'firstName lastName email')
      .populate('airline', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, moderatedBy: req.user._id, moderatedAt: new Date() },
    { new: true }
  );
  if (!review) throw ApiError.notFound('Review not found');
  await recordAudit({
    req,
    action: `review.${req.body.status}`,
    entityType: 'Review',
    entityId: review._id,
  });
  return ok(res, review);
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw ApiError.notFound('Review not found');
  await recordAudit({ req, action: 'review.delete', entityType: 'Review', entityId: review._id });
  return ok(res, { message: 'Review deleted' });
});

// ============ CONTACT MESSAGES ============
export const createContactMessage = asyncHandler(async (req, res) => {
  const message = await ContactMessage.create(req.body);
  return created(res, { id: message._id, message: 'Thanks for reaching out. We will reply shortly.' });
});

export const adminListMessages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = { $regex: String(req.query.q), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }];
  }

  const [items, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ContactMessage.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const updateContactMessage = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.status) update.status = req.body.status;
  if (req.body.reply) {
    update.reply = req.body.reply;
    update.repliedBy = req.user._id;
    update.repliedAt = new Date();
    if (!req.body.status) update.status = 'resolved';
  }
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!message) throw ApiError.notFound('Message not found');
  await recordAudit({
    req,
    action: 'contact.update',
    entityType: 'ContactMessage',
    entityId: message._id,
  });
  return ok(res, message);
});

// ============ SETTINGS ============
export const getPublicSettings = asyncHandler(async (_req, res) => {
  const s = await SystemSettings.getSettings();
  return ok(res, {
    siteName: s.siteName,
    logoUrl: s.logoUrl,
    contactEmail: s.contactEmail,
    contactPhone: s.contactPhone,
    contactAddress: s.contactAddress,
    currency: s.currency,
    maintenanceMode: s.maintenanceMode,
    allowRegistration: s.allowRegistration,
    couponsEnabled: s.couponsEnabled,
    paymentsEnabled: s.paymentsEnabled,
    maxPassengersPerBooking: s.maxPassengersPerBooking,
    freeCancellationHours: s.freeCancellationHours,
    cancellationFeePercent: s.cancellationFeePercent,
  });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await SystemSettings.getSettings();
  return ok(res, settings);
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSettings.getSettings();
  Object.assign(settings, req.body);
  await settings.save();
  invalidateMaintenanceCache();
  await recordAudit({ req, action: 'settings.update', entityType: 'SystemSettings', details: req.body });
  return ok(res, settings);
});

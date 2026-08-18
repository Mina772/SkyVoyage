import { User } from '../models/User.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { AuditLog } from '../models/AuditLog.js';
import { Role, ROLE_LEVELS, ROLE_NAMES } from '../models/Role.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { recordAudit } from '../middleware/audit.js';
import {
  getDashboardOverview,
  getRevenueTrend,
  getBookingTrend,
  getPopularDestinations,
  getPopularAirlines,
  getMostBookedFlights,
  getPaymentStatusBreakdown,
  getCustomerGrowth,
  getUpcomingFlightsSummary,
} from '../services/reportService.js';

// ---------- Analytics ----------
export const overview = asyncHandler(async (_req, res) => ok(res, await getDashboardOverview()));

export const reports = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 30));
  const [
    revenueTrend,
    bookingTrend,
    popularDestinations,
    popularAirlines,
    mostBookedFlights,
    paymentBreakdown,
    customerGrowth,
    flightsSummary,
  ] = await Promise.all([
    getRevenueTrend({ days }),
    getBookingTrend({ days }),
    getPopularDestinations({ limit: 8 }),
    getPopularAirlines({ limit: 8 }),
    getMostBookedFlights({ limit: 8 }),
    getPaymentStatusBreakdown(),
    getCustomerGrowth({ days: Math.max(days, 90) }),
    getUpcomingFlightsSummary(),
  ]);
  return ok(res, {
    revenueTrend,
    bookingTrend,
    popularDestinations,
    popularAirlines,
    mostBookedFlights,
    paymentBreakdown,
    customerGrowth,
    flightsSummary,
  });
});

// ---------- User management ----------
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = { $regex: String(req.query.q), $options: 'i' };
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  return paginated(res, { items: items.map((u) => u.toSafeJSON()), total, page, limit });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const [bookings, payments, activity] = await Promise.all([
    Booking.find({ user: user._id })
      .populate({
        path: 'flight',
        select: 'flightNumber origin destination departureTime',
        populate: [
          { path: 'origin', select: 'iata city' },
          { path: 'destination', select: 'iata city' },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(20),
    Payment.find({ user: user._id }).select('-rawCallback').sort({ createdAt: -1 }).limit(20),
    AuditLog.find({ actor: user._id }).sort({ createdAt: -1 }).limit(20),
  ]);

  return ok(res, { user: user.toSafeJSON(), bookings, payments, activity });
});

const assertCanManage = (actor, target) => {
  if (actor._id.equals(target._id)) {
    throw ApiError.badRequest('You cannot modify your own account from the admin panel');
  }
  if ((ROLE_LEVELS[target.role] || 0) >= (ROLE_LEVELS[actor.role] || 0)) {
    throw ApiError.forbidden('You cannot manage a user with an equal or higher role');
  }
};

export const updateUserRole = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);

  if ((ROLE_LEVELS[req.body.role] || 0) >= (ROLE_LEVELS[req.user.role] || 0)) {
    throw ApiError.forbidden('You cannot grant a role equal to or higher than your own');
  }

  target.role = req.body.role;
  await target.save();
  await recordAudit({
    req,
    action: 'user.role_change',
    entityType: 'User',
    entityId: target._id,
    details: { role: req.body.role },
  });
  return ok(res, target.toSafeJSON());
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);

  target.status = req.body.status;
  await target.save();
  await recordAudit({
    req,
    action: `user.${req.body.status === 'active' ? 'activate' : 'suspend'}`,
    entityType: 'User',
    entityId: target._id,
  });
  return ok(res, target.toSafeJSON());
});

export const deleteUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);

  // Soft delete: keep booking/payment history integrity
  target.status = 'deleted';
  target.email = `deleted-${target._id}@removed.skyvoyage.example.com`;
  await target.save();
  await recordAudit({ req, action: 'user.delete', entityType: 'User', entityId: target._id });
  return ok(res, { message: 'Account deleted' });
});

// ---------- Roles ----------
export const listRoles = asyncHandler(async (_req, res) => {
  let roles = await Role.find().sort({ level: 1 });
  if (roles.length === 0) {
    roles = await Role.insertMany(
      ROLE_NAMES.map((name) => ({
        name,
        level: ROLE_LEVELS[name],
        description: `${name} role`,
        permissions: [],
      }))
    );
  }
  return ok(res, roles);
});

// ---------- Audit logs ----------
export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50 });
  const filter = {};
  if (req.query.action) filter.action = { $regex: String(req.query.action), $options: 'i' };
  if (req.query.entityType) filter.entityType = req.query.entityType;
  if (req.query.actor) filter.actor = req.query.actor;

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actor', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

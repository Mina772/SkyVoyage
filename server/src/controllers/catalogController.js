import { Airline } from '../models/Airline.js';
import { Airport } from '../models/Airport.js';
import { Aircraft } from '../models/Aircraft.js';
import { Coupon } from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { recordAudit } from '../middleware/audit.js';

// ============ AIRPORTS ============
export const listAirports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50, maxLimit: 200 });
  const filter = {};
  const isStaff = req.user && ['support', 'manager', 'admin', 'superadmin'].includes(req.user.role);
  if (!isStaff || req.query.active === 'true') filter.isActive = true;
  if (req.query.country) filter.country = { $regex: String(req.query.country), $options: 'i' };
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.q) {
    const rx = { $regex: String(req.query.q), $options: 'i' };
    filter.$or = [{ name: rx }, { city: rx }, { country: rx }, { iata: rx }];
  }

  const [items, total] = await Promise.all([
    Airport.find(filter).sort({ city: 1 }).skip(skip).limit(limit),
    Airport.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const getAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findById(req.params.id);
  if (!airport) throw ApiError.notFound('Airport not found');
  return ok(res, airport);
});

export const createAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.create(req.body);
  await recordAudit({ req, action: 'airport.create', entityType: 'Airport', entityId: airport._id });
  return created(res, airport);
});

export const updateAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!airport) throw ApiError.notFound('Airport not found');
  await recordAudit({ req, action: 'airport.update', entityType: 'Airport', entityId: airport._id });
  return ok(res, airport);
});

export const deleteAirport = asyncHandler(async (req, res) => {
  const airport = await Airport.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!airport) throw ApiError.notFound('Airport not found');
  await recordAudit({ req, action: 'airport.deactivate', entityType: 'Airport', entityId: airport._id });
  return ok(res, airport);
});

// ============ AIRLINES ============
export const listAirlines = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50, maxLimit: 200 });
  const filter = {};
  const isStaff = req.user && ['support', 'manager', 'admin', 'superadmin'].includes(req.user.role);
  if (!isStaff || req.query.active === 'true') filter.isActive = true;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.q) {
    const rx = { $regex: String(req.query.q), $options: 'i' };
    filter.$or = [{ name: rx }, { code: rx }];
  }

  const [items, total] = await Promise.all([
    Airline.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Airline.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const getAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findById(req.params.id);
  if (!airline) throw ApiError.notFound('Airline not found');
  return ok(res, airline);
});

export const createAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.create(req.body);
  await recordAudit({ req, action: 'airline.create', entityType: 'Airline', entityId: airline._id });
  return created(res, airline);
});

export const updateAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!airline) throw ApiError.notFound('Airline not found');
  await recordAudit({ req, action: 'airline.update', entityType: 'Airline', entityId: airline._id });
  return ok(res, airline);
});

export const deleteAirline = asyncHandler(async (req, res) => {
  const airline = await Airline.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!airline) throw ApiError.notFound('Airline not found');
  await recordAudit({ req, action: 'airline.deactivate', entityType: 'Airline', entityId: airline._id });
  return ok(res, airline);
});

// ============ AIRCRAFT ============
export const listAircraft = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50 });
  const filter = {};
  if (req.query.airline) filter.airline = req.query.airline;
  if (req.query.q) filter.model = { $regex: String(req.query.q), $options: 'i' };

  const [items, total] = await Promise.all([
    Aircraft.find(filter).populate('airline', 'name code').sort({ model: 1 }).skip(skip).limit(limit),
    Aircraft.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const createAircraft = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (!body.airline) delete body.airline;
  const aircraft = await Aircraft.create(body);
  await recordAudit({ req, action: 'aircraft.create', entityType: 'Aircraft', entityId: aircraft._id });
  return created(res, aircraft);
});

export const updateAircraft = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (body.airline === '') body.airline = null;
  const aircraft = await Aircraft.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  if (!aircraft) throw ApiError.notFound('Aircraft not found');
  await recordAudit({ req, action: 'aircraft.update', entityType: 'Aircraft', entityId: aircraft._id });
  return ok(res, aircraft);
});

export const deleteAircraft = asyncHandler(async (req, res) => {
  const aircraft = await Aircraft.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!aircraft) throw ApiError.notFound('Aircraft not found');
  await recordAudit({ req, action: 'aircraft.deactivate', entityType: 'Aircraft', entityId: aircraft._id });
  return ok(res, aircraft);
});

// ============ COUPONS ============
export const listCoupons = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50 });
  const filter = {};
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.q) filter.code = { $regex: String(req.query.q).toUpperCase(), $options: 'i' };

  const [items, total] = await Promise.all([
    Coupon.find(filter)
      .populate('allowedDestinations', 'iata city')
      .populate('allowedAirlines', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Coupon.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  await recordAudit({ req, action: 'coupon.create', entityType: 'Coupon', entityId: coupon._id });
  return created(res, coupon);
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) throw ApiError.notFound('Coupon not found');
  await recordAudit({ req, action: 'coupon.update', entityType: 'Coupon', entityId: coupon._id });
  return ok(res, coupon);
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  await recordAudit({ req, action: 'coupon.delete', entityType: 'Coupon', entityId: coupon._id });
  return ok(res, { message: 'Coupon deleted' });
});

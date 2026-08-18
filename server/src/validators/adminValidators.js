import Joi from 'joi';
import { ROLE_NAMES } from '../models/Role.js';

const objectId = Joi.string().hex().length(24);

export const airlineSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  code: Joi.string().trim().uppercase().min(2).max(3).required(),
  logoUrl: Joi.string().trim().uri().allow(''),
  description: Joi.string().trim().max(2000).allow(''),
  country: Joi.string().trim().max(80).allow(''),
  website: Joi.string().trim().uri().allow(''),
  contactEmail: Joi.string().trim().email().allow(''),
  contactPhone: Joi.string().trim().max(25).allow(''),
  isFeatured: Joi.boolean(),
  isActive: Joi.boolean(),
  rating: Joi.number().min(0).max(5),
});

export const airlineUpdateSchema = airlineSchema.fork(['name', 'code'], (s) => s.optional());

export const airportSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required(),
  iata: Joi.string().trim().uppercase().length(3).required(),
  icao: Joi.string().trim().uppercase().length(4).allow(''),
  city: Joi.string().trim().min(1).max(80).required(),
  country: Joi.string().trim().min(2).max(80).required(),
  timezone: Joi.string().trim().max(50),
  coordinates: Joi.object({
    lat: Joi.number().min(-90).max(90),
    lng: Joi.number().min(-180).max(180),
  }),
  terminals: Joi.array().items(
    Joi.object({ name: Joi.string().trim().max(30), gates: Joi.number().integer().min(0) })
  ),
  imageUrl: Joi.string().trim().uri().allow(''),
  isFeatured: Joi.boolean(),
  isActive: Joi.boolean(),
});

export const airportUpdateSchema = airportSchema.fork(
  ['name', 'iata', 'city', 'country'],
  (s) => s.optional()
);

export const aircraftSchema = Joi.object({
  model: Joi.string().trim().min(2).max(100).required(),
  manufacturer: Joi.string().trim().min(2).max(80).required(),
  registration: Joi.string().trim().uppercase().max(12).allow(''),
  airline: objectId.allow(null, ''),
  totalSeats: Joi.number().integer().min(1).max(900).required(),
  cabinLayouts: Joi.array().items(
    Joi.object({
      cabin: Joi.string().valid('economy', 'premium_economy', 'business', 'first').required(),
      rows: Joi.number().integer().min(1).max(80).required(),
      startRow: Joi.number().integer().min(1).max(100).required(),
      seatsPerRow: Joi.number().integer().min(1).max(12).required(),
      layout: Joi.string().trim().pattern(/^\d(-\d)*$/).required(),
      exitRows: Joi.array().items(Joi.number().integer().min(1)),
    })
  ),
  rangeKm: Joi.number().min(0),
  cruiseSpeedKmh: Joi.number().min(0),
  isActive: Joi.boolean(),
});

export const aircraftUpdateSchema = aircraftSchema.fork(
  ['model', 'manufacturer', 'totalSeats'],
  (s) => s.optional()
);

export const couponSchema = Joi.object({
  code: Joi.string().trim().uppercase().alphanum().min(3).max(20).required(),
  description: Joi.string().trim().max(300).allow(''),
  discountType: Joi.string().valid('percentage', 'fixed').required(),
  discountValue: Joi.number().min(0).required(),
  maxDiscount: Joi.number().min(0).allow(null),
  minBookingValue: Joi.number().min(0),
  startsAt: Joi.date().iso(),
  expiresAt: Joi.date().iso().required(),
  usageLimit: Joi.number().integer().min(1).allow(null),
  perUserLimit: Joi.number().integer().min(1),
  allowedDestinations: Joi.array().items(objectId),
  allowedAirlines: Joi.array().items(objectId),
  isActive: Joi.boolean(),
});

export const couponUpdateSchema = couponSchema.fork(
  ['code', 'discountType', 'discountValue', 'expiresAt'],
  (s) => s.optional()
);

export const updateUserRoleSchema = Joi.object({
  role: Joi.string().valid(...ROLE_NAMES).required(),
});

export const updateUserStatusSchema = Joi.object({
  status: Joi.string().valid('active', 'suspended').required(),
});

export const settingsSchema = Joi.object({
  siteName: Joi.string().trim().min(1).max(80),
  logoUrl: Joi.string().trim().allow(''),
  contactEmail: Joi.string().trim().email(),
  contactPhone: Joi.string().trim().max(30),
  contactAddress: Joi.string().trim().max(200),
  currency: Joi.string().trim().length(3).uppercase(),
  serviceFeePercent: Joi.number().min(0).max(25),
  serviceFeeFixed: Joi.number().min(0),
  bookingHoldMinutes: Joi.number().integer().min(5).max(240),
  freeCancellationHours: Joi.number().min(0),
  cancellationFeePercent: Joi.number().min(0).max(100),
  maintenanceMode: Joi.boolean(),
  allowRegistration: Joi.boolean(),
  autoApproveReviews: Joi.boolean(),
  couponsEnabled: Joi.boolean(),
  paymentsEnabled: Joi.boolean(),
  emailNotifications: Joi.boolean(),
  maxPassengersPerBooking: Joi.number().integer().min(1).max(9),
});

export const reviewModerationSchema = Joi.object({
  status: Joi.string().valid('approved', 'rejected', 'hidden').required(),
});

export const refundSchema = Joi.object({
  amount: Joi.number().min(0.01).required(),
  note: Joi.string().trim().max(500).allow(''),
});

export const contactStatusSchema = Joi.object({
  status: Joi.string().valid('new', 'in_progress', 'resolved', 'archived'),
  reply: Joi.string().trim().max(5000).allow(''),
});

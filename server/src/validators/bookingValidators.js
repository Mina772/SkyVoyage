import Joi from 'joi';
import { CABIN_CLASSES } from '../models/Flight.js';
import { EXTRA_TYPES } from '../models/Booking.js';

const objectId = Joi.string().hex().length(24);

export const passengerSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(60).required(),
  lastName: Joi.string().trim().min(1).max(60).required(),
  dateOfBirth: Joi.date().max('now').required(),
  gender: Joi.string().valid('male', 'female', 'other').required(),
  nationality: Joi.string().trim().min(2).max(60).required(),
  passportNumber: Joi.string().trim().alphanum().max(20).allow('', null),
  passportExpiry: Joi.date().min('now').allow(null),
  email: Joi.string().trim().email().lowercase().allow('', null),
  phone: Joi.string().trim().max(25).allow('', null),
  type: Joi.string().valid('adult', 'child', 'infant').default('adult'),
});

export const createBookingSchema = Joi.object({
  flightId: objectId.required(),
  cabin: Joi.string().valid(...CABIN_CLASSES).required(),
  passengers: Joi.array().items(passengerSchema).min(1).max(9).required(),
  contactEmail: Joi.string().trim().email().lowercase().required(),
  contactPhone: Joi.string().trim().min(6).max(25).required(),
  seatIds: Joi.array().items(objectId).max(9).default([]),
  extras: Joi.array()
    .items(
      Joi.object({
        type: Joi.string().valid(...EXTRA_TYPES).required(),
        quantity: Joi.number().integer().min(1).max(27).default(1),
      })
    )
    .default([]),
  couponCode: Joi.string().trim().uppercase().max(20).allow('', null),
});

export const quoteSchema = Joi.object({
  flightId: objectId.required(),
  cabin: Joi.string().valid(...CABIN_CLASSES).required(),
  passengerCount: Joi.number().integer().min(1).max(9).required(),
  seatIds: Joi.array().items(objectId).max(9).default([]),
  extras: Joi.array()
    .items(
      Joi.object({
        type: Joi.string().valid(...EXTRA_TYPES).required(),
        quantity: Joi.number().integer().min(1).max(27).default(1),
      })
    )
    .default([]),
  couponCode: Joi.string().trim().uppercase().max(20).allow('', null),
});

export const cancelBookingSchema = Joi.object({
  reason: Joi.string().trim().max(500).allow('', null),
});

export const savedPassengerSchema = passengerSchema;

import Joi from 'joi';
import { CABIN_CLASSES, FLIGHT_STATUSES } from '../models/Flight.js';

const objectId = Joi.string().hex().length(24);

export const searchFlightsSchema = Joi.object({
  origin: Joi.string().trim().uppercase().length(3).required(),
  destination: Joi.string().trim().uppercase().length(3).required(),
  date: Joi.date().iso(),
  returnDate: Joi.date().iso().min(Joi.ref('date')),
  passengers: Joi.number().integer().min(1).max(9).default(1),
  cabin: Joi.string()
    .valid(...CABIN_CLASSES)
    .default('economy'),
  airlines: Joi.string().trim(),
  maxStops: Joi.number().integer().min(0).max(3),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  departureWindow: Joi.string().valid('morning', 'afternoon', 'evening', 'night'),
  arrivalWindow: Joi.string().valid('morning', 'afternoon', 'evening', 'night'),
  refundable: Joi.boolean(),
  sort: Joi.string().valid(
    'price', '-price', 'duration', '-duration', 'departure', '-departure', 'arrival', '-arrival'
  ),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(50),
});

const cabinFareSchema = Joi.object({
  cabin: Joi.string().valid(...CABIN_CLASSES).required(),
  baseFare: Joi.number().min(0).required(),
  taxes: Joi.number().min(0).default(0),
  totalSeats: Joi.number().integer().min(0).required(),
  seatsAvailable: Joi.number().integer().min(0).required(),
  baggage: Joi.object({
    cabinKg: Joi.number().min(0),
    checkedKg: Joi.number().min(0),
    checkedBags: Joi.number().integer().min(0),
  }),
  refundable: Joi.boolean(),
  changeFee: Joi.number().min(0),
});

export const createFlightSchema = Joi.object({
  flightNumber: Joi.string().trim().uppercase().min(3).max(8).required(),
  airline: objectId.required(),
  aircraft: objectId.required(),
  origin: objectId.required(),
  destination: objectId.invalid(Joi.ref('origin')).required(),
  departureTime: Joi.date().iso().greater('now').required(),
  arrivalTime: Joi.date().iso().greater(Joi.ref('departureTime')).required(),
  stops: Joi.array().items(
    Joi.object({ airport: objectId.required(), durationMinutes: Joi.number().min(0) })
  ),
  cabins: Joi.array().items(cabinFareSchema).min(1).required(),
  gate: Joi.string().trim().max(10).allow(''),
  terminal: Joi.string().trim().max(10).allow(''),
  cancellationPolicy: Joi.string().trim().max(2000),
  fareRules: Joi.string().trim().max(2000),
  isFeatured: Joi.boolean(),
  isActive: Joi.boolean(),
});

export const updateFlightSchema = createFlightSchema.fork(
  ['flightNumber', 'airline', 'aircraft', 'origin', 'destination', 'departureTime', 'arrivalTime', 'cabins'],
  (s) => s.optional()
).keys({
  departureTime: Joi.date().iso(),
  arrivalTime: Joi.date().iso(),
  status: Joi.string().valid(...FLIGHT_STATUSES),
});

export const flightStatusSchema = Joi.object({
  status: Joi.string().valid(...FLIGHT_STATUSES).required(),
});

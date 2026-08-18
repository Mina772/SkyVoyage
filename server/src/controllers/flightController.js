import { Flight } from '../models/Flight.js';
import { Airline } from '../models/Airline.js';
import { Airport } from '../models/Airport.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { searchFlights } from '../services/flightService.js';
import { generateSeatsForFlight, getSeatMap } from '../services/seatService.js';
import { recordAudit } from '../middleware/audit.js';

const POPULATE = [
  { path: 'airline', select: 'name code logoUrl rating country' },
  { path: 'origin', select: 'name iata city country timezone imageUrl' },
  { path: 'destination', select: 'name iata city country timezone imageUrl' },
  { path: 'aircraft', select: 'model manufacturer totalSeats cabinLayouts' },
];

export const search = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.validatedQuery || req.query, { defaultLimit: 10, maxLimit: 50 });
  const result = await searchFlights({
    query: req.validatedQuery || req.query,
    user: req.user,
    pagination,
  });
  return paginated(res, result);
});

export const getFeatured = asyncHandler(async (req, res) => {
  const flights = await Flight.find({
    isFeatured: true,
    isActive: true,
    status: 'scheduled',
    departureTime: { $gt: new Date() },
  })
    .populate(POPULATE)
    .sort({ departureTime: 1 })
    .limit(8)
    .lean({ virtuals: true });
  return ok(res, flights);
});

export const getById = asyncHandler(async (req, res) => {
  const flight = await Flight.findOne({ _id: req.params.id, isActive: true })
    .populate(POPULATE)
    .populate('stops.airport', 'name iata city country');
  if (!flight) throw ApiError.notFound('Flight not found');
  return ok(res, flight);
});

export const getSeats = asyncHandler(async (req, res) => {
  const flight = await Flight.findOne({ _id: req.params.id, isActive: true });
  if (!flight) throw ApiError.notFound('Flight not found');
  if (!flight.seatsGenerated) {
    await generateSeatsForFlight(flight._id);
  }
  const seats = await getSeatMap(flight._id);
  return ok(res, seats);
});

// ---------- Admin ----------
export const adminList = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.airline) filter.airline = req.query.airline;
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.active === 'false') filter.isActive = false;
  if (req.query.q) filter.flightNumber = { $regex: String(req.query.q).toUpperCase(), $options: 'i' };

  const [items, total] = await Promise.all([
    Flight.find(filter).populate(POPULATE).sort({ departureTime: -1 }).skip(skip).limit(limit),
    Flight.countDocuments(filter),
  ]);
  return paginated(res, { items, total, page, limit });
});

const computeDuration = (dep, arr) => Math.round((new Date(arr) - new Date(dep)) / 60000);

export const createFlight = asyncHandler(async (req, res) => {
  const [airline, origin, destination] = await Promise.all([
    Airline.findById(req.body.airline),
    Airport.findById(req.body.origin),
    Airport.findById(req.body.destination),
  ]);
  if (!airline) throw ApiError.badRequest('Airline not found');
  if (!origin || !destination) throw ApiError.badRequest('Origin or destination airport not found');

  const flight = await Flight.create({
    ...req.body,
    durationMinutes: computeDuration(req.body.departureTime, req.body.arrivalTime),
  });
  await generateSeatsForFlight(flight._id);
  await recordAudit({ req, action: 'flight.create', entityType: 'Flight', entityId: flight._id });
  return created(res, await flight.populate(POPULATE));
});

export const updateFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found');

  Object.assign(flight, req.body);
  if (req.body.departureTime || req.body.arrivalTime) {
    flight.durationMinutes = computeDuration(flight.departureTime, flight.arrivalTime);
  }
  await flight.save();
  await recordAudit({ req, action: 'flight.update', entityType: 'Flight', entityId: flight._id });
  return ok(res, await flight.populate(POPULATE));
});

export const updateFlightStatus = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found');
  flight.status = req.body.status;
  await flight.save();

  // Notify affected customers on delay/cancellation
  if (['delayed', 'cancelled'].includes(req.body.status)) {
    const { Booking } = await import('../models/Booking.js');
    const { notify } = await import('../services/notificationService.js');
    const bookings = await Booking.find({ flight: flight._id, status: 'confirmed' });
    await Promise.all(
      bookings.map((b) =>
        notify({
          userId: b.user,
          type: req.body.status === 'delayed' ? 'flight_delay' : 'flight_cancellation',
          title: req.body.status === 'delayed' ? 'Flight delayed' : 'Flight cancelled',
          message: `Flight ${flight.flightNumber} on your booking ${b.reference} has been ${req.body.status}.`,
          link: `/account/bookings/${b._id}`,
        })
      )
    );
  }

  await recordAudit({
    req,
    action: `flight.status.${req.body.status}`,
    entityType: 'Flight',
    entityId: flight._id,
  });
  return ok(res, flight);
});

export const duplicateFlight = asyncHandler(async (req, res) => {
  const source = await Flight.findById(req.params.id).lean();
  if (!source) throw ApiError.notFound('Flight not found');

  delete source._id;
  delete source.createdAt;
  delete source.updatedAt;
  delete source.__v;
  delete source.id;
  delete source.minPrice;

  // Shift schedule forward one week by default
  const departureTime = new Date(new Date(source.departureTime).getTime() + 7 * 24 * 60 * 60 * 1000);
  const arrivalTime = new Date(new Date(source.arrivalTime).getTime() + 7 * 24 * 60 * 60 * 1000);

  const copy = await Flight.create({
    ...source,
    departureTime,
    arrivalTime,
    status: 'scheduled',
    seatsGenerated: false,
    cabins: source.cabins.map((c) => ({ ...c, seatsAvailable: c.totalSeats })),
  });
  await generateSeatsForFlight(copy._id);
  await recordAudit({ req, action: 'flight.duplicate', entityType: 'Flight', entityId: copy._id });
  return created(res, await copy.populate(POPULATE));
});

export const deactivateFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found');
  flight.isActive = false;
  await flight.save();
  await recordAudit({ req, action: 'flight.deactivate', entityType: 'Flight', entityId: flight._id });
  return ok(res, flight);
});

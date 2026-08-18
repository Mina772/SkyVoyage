import { Flight } from '../models/Flight.js';
import { Airport } from '../models/Airport.js';
import { SearchHistory } from '../models/SearchHistory.js';
import { ApiError } from '../utils/ApiError.js';

const dayRange = (dateStr) => {
  const start = new Date(dateStr);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
};

const SORTS = {
  price: { 'cabins.0.baseFare': 1 },
  '-price': { 'cabins.0.baseFare': -1 },
  duration: { durationMinutes: 1 },
  '-duration': { durationMinutes: -1 },
  departure: { departureTime: 1 },
  '-departure': { departureTime: -1 },
  arrival: { arrivalTime: 1 },
  '-arrival': { arrivalTime: -1 },
};

const timeWindow = {
  morning: [5, 12],
  afternoon: [12, 18],
  evening: [18, 24],
  night: [0, 5],
};

export const searchFlights = async ({ query, user, pagination }) => {
  const {
    origin,
    destination,
    date,
    passengers = 1,
    cabin = 'economy',
    airlines,
    maxStops,
    minPrice,
    maxPrice,
    departureWindow,
    arrivalWindow,
    refundable,
    sort = 'price',
  } = query;

  const [originAirport, destAirport] = await Promise.all([
    Airport.findOne({ iata: origin.toUpperCase(), isActive: true }),
    Airport.findOne({ iata: destination.toUpperCase(), isActive: true }),
  ]);
  if (!originAirport) throw ApiError.badRequest(`Unknown origin airport: ${origin}`);
  if (!destAirport) throw ApiError.badRequest(`Unknown destination airport: ${destination}`);
  if (originAirport._id.equals(destAirport._id)) {
    throw ApiError.badRequest('Origin and destination must be different');
  }

  const filter = {
    origin: originAirport._id,
    destination: destAirport._id,
    isActive: true,
    status: { $in: ['scheduled', 'delayed'] },
    departureTime: { $gt: new Date() },
    cabins: { $elemMatch: { cabin, seatsAvailable: { $gte: passengers } } },
  };

  if (date) {
    const { start, end } = dayRange(date);
    const now = new Date();
    filter.departureTime = { $gte: start > now ? start : now, $lt: end };
  }

  if (airlines) {
    const list = String(airlines).split(',').filter(Boolean);
    if (list.length) filter.airline = { $in: list };
  }

  if (maxStops !== undefined && maxStops !== null && maxStops !== '') {
    filter[`stops.${Number(maxStops)}`] = { $exists: false };
  }

  if (refundable === true || refundable === 'true') {
    filter.cabins.$elemMatch.refundable = true;
  }

  const priceFilter = {};
  if (minPrice !== undefined) priceFilter.$gte = Number(minPrice);
  if (maxPrice !== undefined) priceFilter.$lte = Number(maxPrice);
  if (Object.keys(priceFilter).length) {
    filter.cabins.$elemMatch.baseFare = priceFilter;
  }

  let flights = await Flight.find(filter)
    .populate('airline', 'name code logoUrl rating')
    .populate('origin destination', 'name iata city country timezone')
    .populate('aircraft', 'model manufacturer')
    .sort(SORTS[sort] || SORTS.price)
    .lean({ virtuals: true });

  // Time-of-day windows (post-filter, small result sets per route/day)
  const inWindow = (dateVal, windowName) => {
    const range = timeWindow[windowName];
    if (!range) return true;
    const hour = new Date(dateVal).getUTCHours();
    return range[0] <= hour && hour < range[1];
  };
  if (departureWindow) flights = flights.filter((f) => inWindow(f.departureTime, departureWindow));
  if (arrivalWindow) flights = flights.filter((f) => inWindow(f.arrivalTime, arrivalWindow));

  const total = flights.length;
  const { page, limit, skip } = pagination;
  const items = flights.slice(skip, skip + limit);

  // Fire-and-forget search history
  SearchHistory.create({
    user: user?._id || null,
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    departureDate: date ? new Date(date) : undefined,
    passengers,
    cabin,
    resultsCount: total,
  }).catch(() => {});

  return { items, total, page, limit };
};

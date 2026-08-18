import mongoose from 'mongoose';
import { Seat } from '../models/Seat.js';
import { Flight } from '../models/Flight.js';
import { ApiError } from '../utils/ApiError.js';

const COLUMN_LETTERS = 'ABCDEFGHJK';

const seatPriceFor = (cabin, type, baseFare) => {
  const cabinMultiplier = { economy: 1, premium_economy: 1.4, business: 2, first: 3 }[cabin] || 1;
  const typeFee = {
    standard: 0,
    premium: Math.round(baseFare * 0.06),
    exit_row: Math.round(baseFare * 0.08),
    extra_legroom: Math.round(baseFare * 0.1),
  }[type];
  return Math.round(typeFee * cabinMultiplier);
};

/** Generate the full seat map for a flight from its aircraft cabin layouts. */
export const generateSeatsForFlight = async (flightId) => {
  const flight = await Flight.findById(flightId).populate('aircraft');
  if (!flight) throw ApiError.notFound('Flight not found');
  if (flight.seatsGenerated) return { generated: 0 };

  const layouts = flight.aircraft?.cabinLayouts || [];
  const docs = [];

  for (const layout of layouts) {
    const cabinFare = flight.cabins.find((c) => c.cabin === layout.cabin);
    if (!cabinFare) continue;

    const groups = layout.layout.split('-').map(Number);
    const totalCols = groups.reduce((a, b) => a + b, 0);
    const columns = COLUMN_LETTERS.slice(0, totalCols).split('');
    // Aisle-adjacent columns for premium pricing on wide rows
    const windowCols = [columns[0], columns[columns.length - 1]];

    for (let r = 0; r < layout.rows; r += 1) {
      const row = layout.startRow + r;
      const isExitRow = (layout.exitRows || []).includes(row);
      const isFrontRows = r < 2;
      for (const col of columns) {
        let type = 'standard';
        if (isExitRow) type = 'exit_row';
        else if (isFrontRows) type = 'extra_legroom';
        else if (windowCols.includes(col) && layout.cabin === 'economy' && r < layout.rows / 3) {
          type = 'premium';
        }
        docs.push({
          flight: flight._id,
          seatNumber: `${row}${col}`,
          row,
          column: col,
          cabin: layout.cabin,
          type,
          price: seatPriceFor(layout.cabin, type, cabinFare.baseFare),
          status: 'available',
        });
      }
    }
  }

  if (docs.length > 0) {
    await Seat.insertMany(docs, { ordered: false });
  }
  flight.seatsGenerated = true;
  await flight.save();
  return { generated: docs.length };
};

export const getSeatMap = async (flightId) => {
  const seats = await Seat.find({ flight: flightId })
    .select('seatNumber row column cabin type price status')
    .sort({ row: 1, column: 1 })
    .lean();
  // Never leak who holds/booked a seat
  return seats.map((s) => ({
    ...s,
    status: s.status === 'held' ? 'booked' : s.status,
  }));
};

/**
 * Atomically hold seats for a booking. Prevents double booking:
 * each update only succeeds if the seat is still available (or hold expired).
 */
export const holdSeats = async ({ flightId, seatIds, bookingId, holdMinutes }) => {
  const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);
  const heldIds = [];
  try {
    for (const seatId of seatIds) {
      const seat = await Seat.findOneAndUpdate(
        {
          _id: seatId,
          flight: flightId,
          $or: [
            { status: 'available' },
            { status: 'held', holdExpiresAt: { $lt: new Date() } },
          ],
        },
        { $set: { status: 'held', heldBy: bookingId, holdExpiresAt } },
        { new: true }
      );
      if (!seat) {
        throw ApiError.conflict(
          'One or more selected seats were just taken. Please choose different seats.'
        );
      }
      heldIds.push(seat._id);
    }
  } catch (err) {
    // Roll back partial holds
    if (heldIds.length > 0) {
      await Seat.updateMany(
        { _id: { $in: heldIds }, heldBy: bookingId },
        { $set: { status: 'available', heldBy: null, holdExpiresAt: null } }
      );
    }
    throw err;
  }
  return holdExpiresAt;
};

/** Confirm held seats after successful payment. */
export const confirmSeats = async ({ bookingId }) => {
  await Seat.updateMany(
    { heldBy: bookingId, status: 'held' },
    { $set: { status: 'booked', bookedBy: bookingId, heldBy: null, holdExpiresAt: null } }
  );
};

/** Release seats for cancelled/expired bookings. */
export const releaseSeats = async ({ bookingId }) => {
  await Seat.updateMany(
    {
      $or: [
        { heldBy: bookingId, status: 'held' },
        { bookedBy: bookingId, status: 'booked' },
      ],
    },
    { $set: { status: 'available', heldBy: null, bookedBy: null, holdExpiresAt: null } }
  );
};

/** Decrement cabin availability atomically; fails if not enough seats. */
export const decrementCabinAvailability = async ({ flightId, cabin, count }) => {
  const result = await Flight.updateOne(
    { _id: flightId, cabins: { $elemMatch: { cabin, seatsAvailable: { $gte: count } } } },
    { $inc: { 'cabins.$.seatsAvailable': -count } }
  );
  if (result.modifiedCount !== 1) {
    throw ApiError.conflict('Not enough seats remaining in the selected cabin');
  }
};

export const incrementCabinAvailability = async ({ flightId, cabin, count }) => {
  await Flight.updateOne(
    { _id: flightId, 'cabins.cabin': cabin },
    { $inc: { 'cabins.$.seatsAvailable': count } }
  );
};

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

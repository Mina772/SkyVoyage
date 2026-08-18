import mongoose from 'mongoose';
import { passengerFields } from './Passenger.js';
import { CABIN_CLASSES } from './Flight.js';

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'cancelled',
  'expired',
  'refunded',
  'completed',
];

export const EXTRA_TYPES = [
  'extra_baggage',
  'meal',
  'priority_boarding',
  'lounge_access',
  'travel_insurance',
];

const bookingPassengerSchema = new mongoose.Schema(
  {
    ...passengerFields,
    seat: { type: mongoose.Schema.Types.ObjectId, ref: 'Seat', default: null },
    seatNumber: { type: String, trim: true, uppercase: true, default: null },
  },
  { _id: true }
);

const extraSchema = new mongoose.Schema(
  {
    type: { type: String, enum: EXTRA_TYPES, required: true },
    label: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const priceBreakdownSchema = new mongoose.Schema(
  {
    baseFare: { type: Number, required: true, min: 0 },
    taxes: { type: Number, required: true, min: 0 },
    seatFees: { type: Number, required: true, min: 0, default: 0 },
    extrasTotal: { type: Number, required: true, min: 0, default: 0 },
    serviceFee: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, required: true, min: 0, default: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'USD' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, uppercase: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    flight: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true, index: true },
    cabin: { type: String, enum: CABIN_CLASSES, required: true },
    passengers: {
      type: [bookingPassengerSchema],
      validate: [(v) => v.length > 0 && v.length <= 9, 'Bookings support 1-9 passengers'],
    },
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    contactPhone: { type: String, required: true, trim: true },
    extras: { type: [extraSchema], default: [] },
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
    couponCode: { type: String, trim: true, uppercase: true, default: null },
    price: { type: priceBreakdownSchema, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending', index: true },
    holdExpiresAt: { type: Date, index: true },
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, trim: true },
    refund: {
      status: { type: String, enum: ['none', 'requested', 'processing', 'completed', 'rejected'], default: 'none' },
      amount: { type: Number, min: 0 },
      requestedAt: { type: Date },
      processedAt: { type: Date },
      note: { type: String, trim: true },
    },
    seatsReleased: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, holdExpiresAt: 1 });
bookingSchema.index({ createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);

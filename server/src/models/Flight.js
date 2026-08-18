import mongoose from 'mongoose';

export const FLIGHT_STATUSES = [
  'scheduled',
  'boarding',
  'departed',
  'completed',
  'cancelled',
  'delayed',
];

export const CABIN_CLASSES = ['economy', 'premium_economy', 'business', 'first'];

const cabinFareSchema = new mongoose.Schema(
  {
    cabin: { type: String, enum: CABIN_CLASSES, required: true },
    baseFare: { type: Number, required: true, min: 0 },
    taxes: { type: Number, required: true, min: 0, default: 0 },
    totalSeats: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    baggage: {
      cabinKg: { type: Number, default: 7 },
      checkedKg: { type: Number, default: 23 },
      checkedBags: { type: Number, default: 1 },
    },
    refundable: { type: Boolean, default: false },
    changeFee: { type: Number, default: 50, min: 0 },
  },
  { _id: false }
);

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
    airline: { type: mongoose.Schema.Types.ObjectId, ref: 'Airline', required: true, index: true },
    aircraft: { type: mongoose.Schema.Types.ObjectId, ref: 'Aircraft', required: true },
    origin: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    departureTime: { type: Date, required: true },
    arrivalTime: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    stops: {
      type: [
        {
          airport: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport' },
          durationMinutes: { type: Number, min: 0 },
          _id: false,
        },
      ],
      default: [],
    },
    cabins: {
      type: [cabinFareSchema],
      validate: [(v) => v.length > 0, 'At least one cabin fare is required'],
    },
    status: { type: String, enum: FLIGHT_STATUSES, default: 'scheduled', index: true },
    gate: { type: String, trim: true },
    terminal: { type: String, trim: true },
    cancellationPolicy: {
      type: String,
      trim: true,
      default:
        'Free cancellation up to 24 hours before departure for refundable fares. Non-refundable fares may be cancelled for a travel credit minus applicable fees.',
    },
    fareRules: { type: String, trim: true, default: 'Fare rules apply per cabin class. Name changes are not permitted. Date changes are subject to fare difference and change fees.' },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    seatsGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

flightSchema.index({ origin: 1, destination: 1, departureTime: 1, isActive: 1 });
flightSchema.index({ departureTime: 1, status: 1 });
flightSchema.index({ flightNumber: 1, departureTime: 1 }, { unique: true });
flightSchema.index({ 'cabins.baseFare': 1 });

flightSchema.virtual('minPrice').get(function minPrice() {
  if (!this.cabins?.length) return null;
  return Math.min(...this.cabins.map((c) => c.baseFare + c.taxes));
});

flightSchema.set('toJSON', { virtuals: true });
flightSchema.set('toObject', { virtuals: true });

export const Flight = mongoose.model('Flight', flightSchema);

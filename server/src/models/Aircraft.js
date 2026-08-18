import mongoose from 'mongoose';

const cabinLayoutSchema = new mongoose.Schema(
  {
    cabin: { type: String, enum: ['economy', 'premium_economy', 'business', 'first'], required: true },
    rows: { type: Number, required: true, min: 1 },
    startRow: { type: Number, required: true, min: 1 },
    seatsPerRow: { type: Number, required: true, min: 1, max: 12 },
    layout: { type: String, required: true, trim: true }, // e.g. "3-3", "2-4-2", "1-2-1"
    exitRows: [{ type: Number }],
  },
  { _id: false }
);

const aircraftSchema = new mongoose.Schema(
  {
    model: { type: String, required: true, trim: true, maxlength: 100 },
    manufacturer: { type: String, required: true, trim: true },
    registration: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    airline: { type: mongoose.Schema.Types.ObjectId, ref: 'Airline', index: true },
    totalSeats: { type: Number, required: true, min: 1 },
    cabinLayouts: { type: [cabinLayoutSchema], default: [] },
    rangeKm: { type: Number, min: 0 },
    cruiseSpeedKmh: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Aircraft = mongoose.model('Aircraft', aircraftSchema);

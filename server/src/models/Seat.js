import mongoose from 'mongoose';
import { CABIN_CLASSES } from './Flight.js';

export const SEAT_TYPES = ['standard', 'premium', 'exit_row', 'extra_legroom'];

const seatSchema = new mongoose.Schema(
  {
    flight: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true, index: true },
    seatNumber: { type: String, required: true, uppercase: true, trim: true }, // e.g. 12A
    row: { type: Number, required: true, min: 1 },
    column: { type: String, required: true, uppercase: true, maxlength: 1 },
    cabin: { type: String, enum: CABIN_CLASSES, required: true },
    type: { type: String, enum: SEAT_TYPES, default: 'standard' },
    price: { type: Number, required: true, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['available', 'held', 'booked', 'blocked'],
      default: 'available',
      index: true,
    },
    heldBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    holdExpiresAt: { type: Date, default: null },
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  },
  { timestamps: true }
);

seatSchema.index({ flight: 1, seatNumber: 1 }, { unique: true });
seatSchema.index({ flight: 1, cabin: 1, status: 1 });
seatSchema.index({ holdExpiresAt: 1 }, { sparse: true });

export const Seat = mongoose.model('Seat', seatSchema);

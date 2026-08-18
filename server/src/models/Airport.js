import mongoose from 'mongoose';

const airportSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    iata: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
    },
    icao: { type: String, uppercase: true, trim: true, minlength: 4, maxlength: 4 },
    city: { type: String, required: true, trim: true, index: true },
    country: { type: String, required: true, trim: true, index: true },
    timezone: { type: String, trim: true, default: 'UTC' },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    terminals: [{ name: { type: String, trim: true }, gates: { type: Number, min: 0 } }],
    imageUrl: { type: String, trim: true },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

airportSchema.index({ name: 'text', city: 'text', country: 'text' });

export const Airport = mongoose.model('Airport', airportSchema);

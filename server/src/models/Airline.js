import mongoose from 'mongoose';

const airlineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 120 },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 3,
    },
    logoUrl: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 2000 },
    country: { type: String, trim: true },
    website: { type: String, trim: true },
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    rating: { type: Number, min: 0, max: 5, default: 4.2 },
  },
  { timestamps: true }
);

airlineSchema.index({ name: 'text' });

export const Airline = mongoose.model('Airline', airlineSchema);

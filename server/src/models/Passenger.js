import mongoose from 'mongoose';

export const passengerFields = {
  firstName: { type: String, required: true, trim: true, maxlength: 60 },
  lastName: { type: String, required: true, trim: true, maxlength: 60 },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'], required: true },
  nationality: { type: String, required: true, trim: true },
  passportNumber: { type: String, trim: true, maxlength: 20 },
  passportExpiry: { type: Date },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true, maxlength: 25 },
  type: { type: String, enum: ['adult', 'child', 'infant'], default: 'adult' },
};

// Saved passengers on a user's profile for faster checkout
const passengerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ...passengerFields,
  },
  { timestamps: true }
);

passengerSchema.index({ user: 1, firstName: 1, lastName: 1 });

export const Passenger = mongoose.model('Passenger', passengerSchema);

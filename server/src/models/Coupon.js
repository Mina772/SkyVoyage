import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    description: { type: String, trim: true, maxlength: 300 },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    minBookingValue: { type: Number, min: 0, default: 0 },
    startsAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    perUserLimit: { type: Number, min: 1, default: 1 },
    allowedDestinations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Airport' }],
    allowedAirlines: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Airline' }],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

couponSchema.index({ expiresAt: 1, isActive: 1 });

couponSchema.methods.isValidNow = function isValidNow() {
  const now = new Date();
  if (!this.isActive) return false;
  if (this.startsAt && this.startsAt > now) return false;
  if (this.expiresAt < now) return false;
  if (this.usageLimit && this.usedCount >= this.usageLimit) return false;
  return true;
};

export const Coupon = mongoose.model('Coupon', couponSchema);

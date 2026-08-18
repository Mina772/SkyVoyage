import mongoose from 'mongoose';

export const PAYMENT_STATUSES = [
  'pending',
  'processing',
  'paid',
  'failed',
  'cancelled',
  'refunded',
  'partially_refunded',
];

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, enum: ['paymob'], default: 'paymob' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'EGP' },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
    paymobOrderId: { type: String, index: true, sparse: true },
    paymobTransactionId: { type: String, unique: true, sparse: true },
    paymentKeyIssuedAt: { type: Date },
    idempotencyKey: { type: String, unique: true, sparse: true },
    paidAt: { type: Date },
    failedAt: { type: Date },
    failureReason: { type: String, trim: true },
    refundedAmount: { type: Number, default: 0, min: 0 },
    refundedAt: { type: Date },
    rawCallback: { type: mongoose.Schema.Types.Mixed, select: false },
    cardBrand: { type: String, trim: true },
    cardLast4: { type: String, trim: true, maxlength: 4 },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

export const Payment = mongoose.model('Payment', paymentSchema);

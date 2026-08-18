import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    siteName: { type: String, default: 'SkyVoyage', trim: true },
    logoUrl: { type: String, trim: true, default: '' },
    contactEmail: { type: String, trim: true, default: 'support@skyvoyage.example.com' },
    contactPhone: { type: String, trim: true, default: '+20 2 2266 7788' },
    contactAddress: { type: String, trim: true, default: '14 Nile Corniche, Cairo, Egypt' },
    currency: { type: String, default: 'USD', trim: true },
    serviceFeePercent: { type: Number, default: 3, min: 0, max: 25 },
    serviceFeeFixed: { type: Number, default: 5, min: 0 },
    bookingHoldMinutes: { type: Number, default: 30, min: 5, max: 240 },
    freeCancellationHours: { type: Number, default: 24, min: 0 },
    cancellationFeePercent: { type: Number, default: 10, min: 0, max: 100 },
    maintenanceMode: { type: Boolean, default: false },
    allowRegistration: { type: Boolean, default: true },
    autoApproveReviews: { type: Boolean, default: false },
    couponsEnabled: { type: Boolean, default: true },
    paymentsEnabled: { type: Boolean, default: true },
    emailNotifications: { type: Boolean, default: true },
    maxPassengersPerBooking: { type: Number, default: 9, min: 1, max: 9 },
  },
  { timestamps: true }
);

systemSettingsSchema.statics.getSettings = async function getSettings() {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) settings = await this.create({ key: 'global' });
  return settings;
};

export const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);

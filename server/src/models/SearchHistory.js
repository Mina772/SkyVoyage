import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    origin: { type: String, trim: true, uppercase: true },
    destination: { type: String, trim: true, uppercase: true },
    departureDate: { type: Date },
    returnDate: { type: Date },
    passengers: { type: Number, min: 1, default: 1 },
    cabin: { type: String, trim: true },
    resultsCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

searchHistorySchema.index({ createdAt: -1 });
searchHistorySchema.index({ origin: 1, destination: 1 });

export const SearchHistory = mongoose.model('SearchHistory', searchHistorySchema);

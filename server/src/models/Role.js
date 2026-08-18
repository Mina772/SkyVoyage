import mongoose from 'mongoose';

export const ROLE_NAMES = ['customer', 'support', 'manager', 'admin', 'superadmin'];

export const ROLE_LEVELS = {
  customer: 1,
  support: 2,
  manager: 3,
  admin: 4,
  superadmin: 5,
};

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, enum: ROLE_NAMES },
    level: { type: Number, required: true, min: 1, max: 5 },
    description: { type: String, trim: true },
    permissions: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

export const Role = mongoose.model('Role', roleSchema);

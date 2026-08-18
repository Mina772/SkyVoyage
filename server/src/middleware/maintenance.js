import { SystemSettings } from '../models/SystemSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLE_LEVELS } from '../models/Role.js';

let cached = { value: false, fetchedAt: 0 };
const TTL_MS = 30 * 1000;

export const invalidateMaintenanceCache = () => {
  cached = { value: false, fetchedAt: 0 };
};

export const maintenanceGuard = asyncHandler(async (req, _res, next) => {
  // Allow auth + settings + payment webhooks even in maintenance
  const exemptPrefixes = ['/api/auth', '/api/settings/public', '/api/payments/webhook', '/api/health'];
  if (exemptPrefixes.some((p) => req.originalUrl.startsWith(p))) return next();

  const now = Date.now();
  if (now - cached.fetchedAt > TTL_MS) {
    const settings = await SystemSettings.getSettings();
    cached = { value: settings.maintenanceMode, fetchedAt: now };
  }

  if (cached.value && (ROLE_LEVELS[req.user?.role] || 0) < ROLE_LEVELS.admin) {
    throw new ApiError(503, 'The platform is under scheduled maintenance. Please try again shortly.');
  }
  return next();
});

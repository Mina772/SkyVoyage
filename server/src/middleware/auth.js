import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';
import { ROLE_LEVELS } from '../models/Role.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return null;
};

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt');
  if (!user) throw ApiError.unauthorized('Account no longer exists');
  if (user.status !== 'active') throw ApiError.forbidden('Account is suspended or deactivated');
  if (
    user.passwordChangedAt &&
    payload.iat * 1000 < user.passwordChangedAt.getTime()
  ) {
    throw ApiError.unauthorized('Password changed recently, please log in again');
  }

  req.user = user;
  next();
});

// Optional authentication (e.g. search history attribution)
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwt.secret);
    const user = await User.findById(payload.sub);
    if (user && user.status === 'active') req.user = user;
  } catch {
    // ignore invalid token for optional auth
  }
  return next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
  return next();
};

// Allow anyone with at least the given role level (staff hierarchy)
export const minRole = (role) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if ((ROLE_LEVELS[req.user.role] || 0) < (ROLE_LEVELS[role] || 99)) {
    return next(ApiError.forbidden());
  }
  return next();
};

import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created } from '../utils/apiResponse.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
} from '../services/tokenService.js';
import { generateToken, hashToken } from '../utils/generateRef.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { recordAudit } from '../middleware/audit.js';
import { logger } from '../utils/logger.js';

const MAX_LOGIN_ATTEMPTS = 8;
const LOCK_MINUTES = 15;

const sendAuthResponse = (res, user, statusFn) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions());
  return statusFn(res, { user: user.toSafeJSON(), accessToken });
};

export const register = asyncHandler(async (req, res) => {
  const settings = await SystemSettings.getSettings();
  if (!settings.allowRegistration) {
    throw ApiError.forbidden('New registrations are currently disabled');
  }

  const { firstName, lastName, email, password, phone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const emailVerificationToken = generateToken(24);
  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    emailVerificationToken: hashToken(emailVerificationToken),
  });

  // Email delivery infrastructure would send this token; expose in logs for development only.
  logger.debug(`Email verification token for ${email}: ${emailVerificationToken}`);

  await recordAudit({ req, action: 'user.register', entityType: 'User', entityId: user._id });
  return sendAuthResponse(res, user, created);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select(
    '+password +loginAttempts +lockUntil +passwordChangedAt'
  );
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  if (user.isLocked()) {
    throw ApiError.tooMany('Account temporarily locked due to repeated failed logins. Try again later.');
  }
  if (user.status === 'suspended') throw ApiError.forbidden('This account has been suspended');
  if (user.status === 'deleted') throw ApiError.unauthorized('Invalid email or password');

  const match = await user.comparePassword(password);
  if (!match) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      user.loginAttempts = 0;
    }
    await user.save();
    throw ApiError.unauthorized('Invalid email or password');
  }

  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();

  await recordAudit({ req, action: 'user.login', entityType: 'User', entityId: user._id });
  return sendAuthResponse(res, user, ok);
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw ApiError.unauthorized('Refresh token missing');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active') throw ApiError.unauthorized('Account unavailable');

  return sendAuthResponse(res, user, ok);
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('refreshToken', { ...refreshCookieOptions(), maxAge: 0 });
  return ok(res, { message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => ok(res, { user: req.user.toSafeJSON() }));

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, status: 'active' });

  // Always respond identically to avoid account enumeration
  const genericResponse = () =>
    ok(res, { message: 'If an account exists for this email, a reset link has been sent.' });

  if (!user) return genericResponse();

  const resetToken = generateToken(24);
  user.passwordResetToken = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  // Email delivery infrastructure would send this token; expose in logs for development only.
  logger.debug(`Password reset token for ${email}: ${resetToken}`);

  return genericResponse();
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOne({
    passwordResetToken: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired');

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  await recordAudit({ req, action: 'user.password_reset', entityType: 'User', entityId: user._id });
  return ok(res, { message: 'Password has been reset. You can now log in.' });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const user = await User.findOne({ emailVerificationToken: hashToken(token) }).select(
    '+emailVerificationToken'
  );
  if (!user) throw ApiError.badRequest('Verification link is invalid');

  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();

  return ok(res, { message: 'Email verified successfully' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const match = await user.comparePassword(currentPassword);
  if (!match) throw ApiError.badRequest('Current password is incorrect');

  user.password = newPassword;
  await user.save();

  await recordAudit({ req, action: 'user.password_change', entityType: 'User', entityId: user._id });
  return ok(res, { message: 'Password updated successfully' });
});

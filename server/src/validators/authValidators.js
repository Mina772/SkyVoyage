import Joi from 'joi';

const password = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  });

export const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(60).required(),
  lastName: Joi.string().trim().min(1).max(60).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: password.required(),
  phone: Joi.string().trim().max(25).allow('', null),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().required(),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().trim().required(),
  password: password.required(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: password.required(),
});

export const updateProfileSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(60),
  lastName: Joi.string().trim().min(1).max(60),
  phone: Joi.string().trim().max(25).allow(''),
  nationality: Joi.string().trim().max(60).allow(''),
  dateOfBirth: Joi.date().max('now'),
  gender: Joi.string().valid('male', 'female', 'other'),
  preferences: Joi.object({
    currency: Joi.string().trim().length(3).uppercase(),
    newsletter: Joi.boolean(),
    seatPreference: Joi.string().valid('window', 'aisle', 'middle', 'none'),
  }),
});

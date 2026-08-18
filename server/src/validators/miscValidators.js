import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const contactMessageSchema = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  email: Joi.string().trim().email().lowercase().required(),
  subject: Joi.string().trim().min(2).max(200).required(),
  message: Joi.string().trim().min(5).max(5000).required(),
});

export const createReviewSchema = Joi.object({
  bookingId: objectId.required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().trim().min(2).max(120).required(),
  comment: Joi.string().trim().min(5).max(2000).required(),
});

export const idParamSchema = Joi.object({
  id: objectId.required(),
});

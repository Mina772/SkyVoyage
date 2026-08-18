import { ApiError } from '../utils/ApiError.js';

/**
 * Validate a request segment against a Joi schema.
 * @param {import('joi').Schema} schema
 * @param {'body'|'query'|'params'} segment
 */
export const validate = (schema, segment = 'body') => (req, _res, next) => {
  const { error, value } = schema.validate(req[segment], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    const details = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/"/g, ''),
    }));
    return next(ApiError.unprocessable('Validation failed', details));
  }
  if (segment === 'query') {
    req.validatedQuery = value;
  } else {
    req[segment] = value;
  }
  return next();
};

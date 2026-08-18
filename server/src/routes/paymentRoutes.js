import { Router } from 'express';
import Joi from 'joi';
import * as payments from '../controllers/paymentController.js';
import { protect, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';
import { idParamSchema } from '../validators/miscValidators.js';

const router = Router();

const checkoutSchema = Joi.object({
  bookingId: Joi.string().hex().length(24).required(),
});

// Paymob server-to-server webhook (no auth - verified by HMAC)
router.post('/webhook/paymob', payments.paymobWebhook);

router.post('/checkout', protect, paymentLimiter, validate(checkoutSchema), payments.createCheckout);
router.get('/verify', protect, payments.verifyReturn);
router.get('/admin/all', protect, minRole('manager'), payments.adminList);
router.get('/:id/status', protect, validate(idParamSchema, 'params'), payments.getStatus);

export default router;

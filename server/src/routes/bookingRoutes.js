import { Router } from 'express';
import * as bookings from '../controllers/bookingController.js';
import { protect, optionalAuth, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBookingSchema,
  quoteSchema,
  cancelBookingSchema,
} from '../validators/bookingValidators.js';
import { idParamSchema } from '../validators/miscValidators.js';
import { refundSchema } from '../validators/adminValidators.js';

const router = Router();

router.get('/extras', bookings.getExtrasCatalog);
router.post('/quote', optionalAuth, validate(quoteSchema), bookings.quote);

router.use(protect);

router.post('/', validate(createBookingSchema), bookings.create);
router.get('/mine', bookings.listMine);

// Admin
router.get('/admin/all', minRole('support'), bookings.adminList);
router.get('/admin/:id', minRole('support'), validate(idParamSchema, 'params'), bookings.adminGetById);
router.post(
  '/admin/:id/confirm',
  minRole('manager'),
  validate(idParamSchema, 'params'),
  bookings.adminConfirm
);
router.post(
  '/admin/:id/refund',
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(refundSchema),
  bookings.adminRefund
);

router.get('/:id', validate(idParamSchema, 'params'), bookings.getById);
router.post(
  '/:id/cancel',
  validate(idParamSchema, 'params'),
  validate(cancelBookingSchema),
  bookings.cancel
);

export default router;

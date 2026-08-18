import { Router } from 'express';
import * as flights from '../controllers/flightController.js';
import { protect, optionalAuth, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  searchFlightsSchema,
  createFlightSchema,
  updateFlightSchema,
  flightStatusSchema,
} from '../validators/flightValidators.js';
import { idParamSchema } from '../validators/miscValidators.js';

const router = Router();

// Public
router.get('/search', optionalAuth, validate(searchFlightsSchema, 'query'), flights.search);
router.get('/featured', flights.getFeatured);

// Admin (declare static paths before /:id)
router.get('/admin/all', protect, minRole('manager'), flights.adminList);
router.post('/', protect, minRole('manager'), validate(createFlightSchema), flights.createFlight);
router.patch(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(updateFlightSchema),
  flights.updateFlight
);
router.patch(
  '/:id/status',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(flightStatusSchema),
  flights.updateFlightStatus
);
router.post(
  '/:id/duplicate',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  flights.duplicateFlight
);
router.delete(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  flights.deactivateFlight
);

// Public detail routes
router.get('/:id', validate(idParamSchema, 'params'), flights.getById);
router.get('/:id/seats', validate(idParamSchema, 'params'), flights.getSeats);

export default router;

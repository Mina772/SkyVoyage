import { Router } from 'express';
import * as catalog from '../controllers/catalogController.js';
import { protect, optionalAuth, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  airlineSchema,
  airlineUpdateSchema,
  airportSchema,
  airportUpdateSchema,
  aircraftSchema,
  aircraftUpdateSchema,
  couponSchema,
  couponUpdateSchema,
} from '../validators/adminValidators.js';
import { idParamSchema } from '../validators/miscValidators.js';

export const airportRouter = Router();
airportRouter.get('/', optionalAuth, catalog.listAirports);
airportRouter.get('/:id', validate(idParamSchema, 'params'), catalog.getAirport);
airportRouter.post('/', protect, minRole('manager'), validate(airportSchema), catalog.createAirport);
airportRouter.patch(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(airportUpdateSchema),
  catalog.updateAirport
);
airportRouter.delete(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  catalog.deleteAirport
);

export const airlineRouter = Router();
airlineRouter.get('/', optionalAuth, catalog.listAirlines);
airlineRouter.get('/:id', validate(idParamSchema, 'params'), catalog.getAirline);
airlineRouter.post('/', protect, minRole('manager'), validate(airlineSchema), catalog.createAirline);
airlineRouter.patch(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(airlineUpdateSchema),
  catalog.updateAirline
);
airlineRouter.delete(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  catalog.deleteAirline
);

export const aircraftRouter = Router();
aircraftRouter.get('/', protect, minRole('support'), catalog.listAircraft);
aircraftRouter.post('/', protect, minRole('manager'), validate(aircraftSchema), catalog.createAircraft);
aircraftRouter.patch(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(aircraftUpdateSchema),
  catalog.updateAircraft
);
aircraftRouter.delete(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  catalog.deleteAircraft
);

export const couponRouter = Router();
couponRouter.get('/', protect, minRole('manager'), catalog.listCoupons);
couponRouter.post('/', protect, minRole('manager'), validate(couponSchema), catalog.createCoupon);
couponRouter.patch(
  '/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  validate(couponUpdateSchema),
  catalog.updateCoupon
);
couponRouter.delete(
  '/:id',
  protect,
  minRole('admin'),
  validate(idParamSchema, 'params'),
  catalog.deleteCoupon
);

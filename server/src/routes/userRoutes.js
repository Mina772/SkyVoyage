import { Router } from 'express';
import * as users from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/authValidators.js';
import { savedPassengerSchema } from '../validators/bookingValidators.js';
import { idParamSchema } from '../validators/miscValidators.js';

const router = Router();

router.use(protect);

router.patch('/profile', validate(updateProfileSchema), users.updateProfile);

router.get('/passengers', users.listSavedPassengers);
router.post('/passengers', validate(savedPassengerSchema), users.createSavedPassenger);
router.patch(
  '/passengers/:id',
  validate(idParamSchema, 'params'),
  validate(savedPassengerSchema),
  users.updateSavedPassenger
);
router.delete('/passengers/:id', validate(idParamSchema, 'params'), users.deleteSavedPassenger);

router.get('/favorites', users.listFavorites);
router.post('/favorites/:id', validate(idParamSchema, 'params'), users.toggleFavorite);

router.get('/notifications', users.listNotifications);
router.patch('/notifications/read-all', users.markAllNotificationsRead);
router.patch('/notifications/:id/read', validate(idParamSchema, 'params'), users.markNotificationRead);

export default router;

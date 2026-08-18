import { Router } from 'express';
import * as content from '../controllers/contentController.js';
import { protect, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  contactMessageSchema,
  createReviewSchema,
  idParamSchema,
} from '../validators/miscValidators.js';
import {
  reviewModerationSchema,
  contactStatusSchema,
  settingsSchema,
} from '../validators/adminValidators.js';

export const reviewRouter = Router();
reviewRouter.get('/', content.listPublicReviews);
reviewRouter.get('/mine', protect, content.listMyReviews);
reviewRouter.post('/', protect, validate(createReviewSchema), content.createReview);
reviewRouter.get('/admin/all', protect, minRole('support'), content.adminListReviews);
reviewRouter.patch(
  '/admin/:id',
  protect,
  minRole('support'),
  validate(idParamSchema, 'params'),
  validate(reviewModerationSchema),
  content.moderateReview
);
reviewRouter.delete(
  '/admin/:id',
  protect,
  minRole('manager'),
  validate(idParamSchema, 'params'),
  content.deleteReview
);

export const contactRouter = Router();
contactRouter.post('/', validate(contactMessageSchema), content.createContactMessage);
contactRouter.get('/admin/all', protect, minRole('support'), content.adminListMessages);
contactRouter.patch(
  '/admin/:id',
  protect,
  minRole('support'),
  validate(idParamSchema, 'params'),
  validate(contactStatusSchema),
  content.updateContactMessage
);

export const settingsRouter = Router();
settingsRouter.get('/public', content.getPublicSettings);
settingsRouter.get('/', protect, minRole('admin'), content.getSettings);
settingsRouter.patch('/', protect, minRole('superadmin'), validate(settingsSchema), content.updateSettings);

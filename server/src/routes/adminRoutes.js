import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import { protect, minRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserRoleSchema, updateUserStatusSchema } from '../validators/adminValidators.js';
import { idParamSchema } from '../validators/miscValidators.js';

const router = Router();

router.use(protect);

// Analytics
router.get('/overview', minRole('support'), admin.overview);
router.get('/reports', minRole('manager'), admin.reports);

// Users
router.get('/users', minRole('support'), admin.listUsers);
router.get('/users/:id', minRole('support'), validate(idParamSchema, 'params'), admin.getUser);
router.patch(
  '/users/:id/role',
  minRole('admin'),
  validate(idParamSchema, 'params'),
  validate(updateUserRoleSchema),
  admin.updateUserRole
);
router.patch(
  '/users/:id/status',
  minRole('admin'),
  validate(idParamSchema, 'params'),
  validate(updateUserStatusSchema),
  admin.updateUserStatus
);
router.delete('/users/:id', minRole('superadmin'), validate(idParamSchema, 'params'), admin.deleteUser);

// Roles
router.get('/roles', minRole('admin'), admin.listRoles);

// Audit logs
router.get('/audit-logs', minRole('admin'), admin.listAuditLogs);

export default router;

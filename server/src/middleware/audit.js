import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

export const recordAudit = async ({ req, action, entityType, entityId, details }) => {
  try {
    await AuditLog.create({
      actor: req?.user?._id,
      actorEmail: req?.user?.email,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      details,
      ip: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });
  } catch (err) {
    logger.warn(`Failed to record audit log: ${err.message}`);
  }
};

// Middleware form for simple route-level auditing
export const audit = (action, entityType) => (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 400) {
      recordAudit({
        req,
        action,
        entityType,
        entityId: req.params?.id,
        details: { method: req.method, path: req.originalUrl },
      });
    }
  });
  next();
};

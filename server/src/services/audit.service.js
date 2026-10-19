import { prisma } from '../config/prisma.js';

export const logAudit = async ({ actorId, action, targetType, targetId, details, req }) => {
  try {
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) : null;
    await prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action,
        targetType,
        targetId: targetId ? String(targetId) : null,
        details: details ? JSON.stringify(details) : null,
        ipAddress: ipAddress ? String(ipAddress).slice(0, 45) : null,
      },
    });
  } catch (error) {
    console.error('[AuditLog Error]: Failed to write audit record:', error.message);
  }
};

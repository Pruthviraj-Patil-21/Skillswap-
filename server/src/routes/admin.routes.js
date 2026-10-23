import { Router } from 'express';
import {
  getAdminOverview,
  getStudents,
  getStudentById,
  updateVerification,
  updateStudentStatus,
  updateRole,
  getReports,
  updateReport,
  getAuditLogs,
  getAdministrators,
  createAdministrator,
  updateAdminRole,
  removeAdministrator,
  transferOwnership,
  getPlatformHealth,
  getSettings,
  updateSettings,
  getAdminSkills,
  removeUserSkill,
  getStudentVerificationDocument,
  deleteStudentVerificationDocument,
  cleanupVerificationDocuments,
  cleanupVerificationSchema,
  updateVerificationSchema,
  updateStudentStatusSchema,
  updateRoleSchema,
  updateReportSchema,
  createAdminSchema,
  updateAdminRoleSchema,
  transferOwnershipSchema,
  updateSettingsSchema,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRoles } from '../middlewares/rbac.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

// 1. All administrative routes require valid authenticated session
router.use(authenticate);

// 2. Overview & Real Campus Statistics
// Accessible to PLATFORM_ADMIN, COLLEGE_ADMIN, and TECHNICAL_ADMIN
router.get(
  '/overview',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'),
  getAdminOverview
);

// 3. Student Account Management & Verification Queue
// Accessible to PLATFORM_ADMIN and COLLEGE_ADMIN
router.get(
  '/students',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  getStudents
);

router.get(
  '/students/:studentId',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  getStudentById
);

router.patch(
  '/students/:studentId/verification',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  validate(updateVerificationSchema),
  updateVerification
);

router.get(
  '/students/:studentId/verification-document',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  getStudentVerificationDocument
);

router.delete(
  '/students/:studentId/verification-document',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  deleteStudentVerificationDocument
);

router.post(
  '/verification-documents/cleanup',
  requireRoles('PLATFORM_ADMIN'),
  validate(cleanupVerificationSchema),
  cleanupVerificationDocuments
);

router.patch(
  '/students/:studentId/status',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  validate(updateStudentStatusSchema),
  updateStudentStatus
);

router.patch(
  '/students/:studentId/role',
  requireRoles('PLATFORM_ADMIN'),
  validate(updateRoleSchema),
  updateRole
);

// 4. Campus Reports & Disciplinary Moderation
// Accessible to PLATFORM_ADMIN and COLLEGE_ADMIN
router.get(
  '/reports',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  getReports
);

router.patch(
  '/reports/:reportId',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  validate(updateReportSchema),
  updateReport
);

// 5. Skill Catalog Moderation & Student Offering Moderation
router.get(
  '/skills',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'),
  getAdminSkills
);

router.delete(
  '/user-skills/:userSkillId',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN'),
  removeUserSkill
);

// 6. Security & Governance Audit Trail (Immutable)
// Accessible to PLATFORM_ADMIN, COLLEGE_ADMIN, and TECHNICAL_ADMIN
router.get(
  '/audit',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'),
  getAuditLogs
);

router.get(
  '/audit-logs',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'),
  getAuditLogs
);

// 7. Administrator Management & Operational Ownership Transfer
// Accessible strictly to PLATFORM_ADMIN (super-admin least privilege)
router.get(
  '/administrators',
  requireRoles('PLATFORM_ADMIN'),
  getAdministrators
);

router.post(
  '/administrators',
  requireRoles('PLATFORM_ADMIN'),
  validate(createAdminSchema),
  createAdministrator
);

router.patch(
  '/administrators/:adminId/role',
  requireRoles('PLATFORM_ADMIN'),
  validate(updateAdminRoleSchema),
  updateAdminRole
);

router.delete(
  '/administrators/:adminId',
  requireRoles('PLATFORM_ADMIN'),
  removeAdministrator
);

router.post(
  '/ownership-transfer',
  requireRoles('PLATFORM_ADMIN'),
  validate(transferOwnershipSchema),
  transferOwnership
);

// 8. Platform Health, Diagnostics, and Operational Settings
router.get(
  '/health',
  requireRoles('PLATFORM_ADMIN', 'TECHNICAL_ADMIN'),
  getPlatformHealth
);

router.get(
  '/settings',
  requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'),
  getSettings
);

router.patch(
  '/settings',
  requireRoles('PLATFORM_ADMIN'),
  validate(updateSettingsSchema),
  updateSettings
);

export default router;

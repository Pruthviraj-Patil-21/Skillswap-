import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';
import { isPgVectorAvailable } from '../services/pgvector.service.js';
import { getProviderInfo } from '../services/ai.service.js';
import {
  getPlatformSettings,
  updatePlatformSettings,
  transferOperationalOwnership,
} from '../services/settings.service.js';
import { PRIVATE_DOCUMENTS_DIR, validateDocumentFileContent } from '../middlewares/verificationUpload.middleware.js';

export const updateVerificationSchema = {
  body: z.object({
    status: z.enum(['APPROVED', 'REJECTED']),
    notes: z.string().max(500).optional(),
  }),
};

export const cleanupVerificationSchema = {
  body: z
    .object({
      daysOld: z.number().int().min(0).optional(),
      onlyApproved: z.boolean().optional(),
    })
    .optional(),
};

export const updateStudentStatusSchema = {
  body: z.object({
    isSuspended: z.boolean(),
    suspensionReason: z.string().max(500).optional(),
  }),
};

export const updateRoleSchema = {
  body: z.object({
    role: z.enum(['STUDENT', 'PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN']),
  }),
};

export const updateReportSchema = {
  body: z.object({
    status: z.enum(['PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
    adminNotes: z.string().max(1000).optional(),
  }),
};

export const createAdminSchema = {
  body: z.object({
    fullName: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Valid college email required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN']),
    department: z.string().min(2, 'Department is required'),
  }),
};

export const updateAdminRoleSchema = {
  body: z.object({
    role: z.enum(['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN']),
  }),
};

export const transferOwnershipSchema = {
  body: z.object({
    targetAdminEmail: z.string().email(),
    operationalMode: z.enum(['DEV_TEAM_MANAGED', 'SHARED_GOVERNANCE', 'COLLEGE_OPERATED']).optional(),
    collegeEntity: z.string().min(2).optional(),
    notes: z.string().max(1000).optional(),
  }),
};

export const updateSettingsSchema = {
  body: z.object({
    collegeName: z.string().min(2).optional(),
    collegeDomain: z.string().min(2).optional(),
    allowedDomains: z.array(z.string()).optional(),
    operationalMode: z.enum(['DEV_TEAM_MANAGED', 'SHARED_GOVERNANCE', 'COLLEGE_OPERATED']).optional(),
    verificationPolicy: z
      .object({
        requireStudentIdCard: z.boolean().optional(),
        requireInstitutionalEmail: z.boolean().optional(),
        autoApproveCollegeDomain: z.boolean().optional(),
      })
      .optional(),
    moderationPolicy: z
      .object({
        maxPendingReportsBeforeAlert: z.number().optional(),
        autoSuspendThreshold: z.number().optional(),
      })
      .optional(),
  }),
};

/**
 * Overview metrics aggregated from actual database records.
 */
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalStudents,
      verifiedStudents,
      pendingVerifications,
      suspendedStudents,
      totalRequests,
      pendingRequests,
      completedExchanges,
      unresolvedReports,
      recentAuditLogs,
      popularSkills,
      settings,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'STUDENT', isVerified: true } }),
      prisma.user.count({ where: { role: 'STUDENT', verificationStatus: 'PENDING' } }),
      prisma.user.count({ where: { role: 'STUDENT', isSuspended: true } }),
      prisma.exchangeRequest.count(),
      prisma.exchangeRequest.count({ where: { status: 'PENDING' } }),
      prisma.exchangeRequest.count({ where: { status: 'COMPLETED' } }),
      prisma.report.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } } }),
      prisma.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { fullName: true, email: true, role: true } } },
      }),
      prisma.userSkill.groupBy({
        by: ['skillId'],
        _count: { skillId: true },
        orderBy: { _count: { skillId: 'desc' } },
        take: 5,
      }),
      getPlatformSettings(),
    ]);

    // Populate skill names for popular skills
    const popularSkillDetails = await Promise.all(
      popularSkills.map(async (ps) => {
        const skill = await prisma.skill.findUnique({
          where: { id: ps.skillId },
          include: { category: true },
        });
        return {
          id: ps.skillId,
          name: skill?.name || 'Unknown Skill',
          category: skill?.category?.name || 'General',
          count: ps._count.skillId,
        };
      })
    );

    return successResponse(res, 'Admin dashboard metrics retrieved.', {
      stats: {
        totalStudents,
        verifiedStudents,
        pendingVerifications,
        suspendedStudents,
        totalRequests,
        pendingRequests,
        completedExchanges,
        unresolvedReports,
      },
      popularSkills: popularSkillDetails,
      recentAuditLogs,
      settings: {
        operationalMode: settings.operationalMode,
        collegeName: settings.collegeName,
        handover: settings.handover,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Filtered, paginated list of students.
 */
export const getStudents = async (req, res, next) => {
  try {
    const { q, department, year, verificationStatus, isSuspended, page = 1, limit = 20 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = {
      role: 'STUDENT',
      ...(q
        ? {
            OR: [
              { fullName: { contains: String(q), mode: 'insensitive' } },
              { email: { contains: String(q), mode: 'insensitive' } },
              { collegeId: { contains: String(q), mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(verificationStatus ? { verificationStatus: String(verificationStatus) } : {}),
      ...(isSuspended !== undefined && isSuspended !== '' ? { isSuspended: isSuspended === 'true' } : {}),
      ...(department || year
        ? {
            profile: {
              ...(department ? { department: String(department) } : {}),
              ...(year ? { year: String(year) } : {}),
            },
          }
        : {}),
    };

    const [total, students] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: {
          profile: {
            include: {
              skills: {
                include: { skill: { include: { category: true } } },
              },
            },
          },
          _count: {
            select: {
              sentRequests: true,
              receivedRequests: true,
              reportsAgainst: true,
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const sanitized = students.map((s) => {
      const { passwordHash: _, ...rest } = s;
      return rest;
    });

    return successResponse(res, 'Students retrieved.', {
      items: sanitized,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        pages: Math.ceil(total / take) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get detailed student profile for administrative inspection.
 */
export const getStudentById = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        profile: {
          include: {
            skills: {
              include: { skill: { include: { category: true } } },
            },
          },
        },
        reportsAgainst: {
          include: { reporter: { select: { id: true, fullName: true, email: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            sentRequests: true,
            receivedRequests: true,
            feedbacksReceived: true,
          },
        },
      },
    });

    if (!student) {
      throw new NotFoundError('Student not found.');
    }

    const { passwordHash: _, ...sanitized } = student;
    return successResponse(res, 'Student details retrieved.', sanitized);
  } catch (error) {
    next(error);
  }
};

/**
 * Approve or reject student college verification.
 */
export const updateVerification = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { status, notes } = req.body;

    const student = await prisma.user.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      throw new NotFoundError('Student not found.');
    }

    const isVerified = status === 'APPROVED';

    const updated = await prisma.user.update({
      where: { id: studentId },
      data: {
        isVerified,
        verificationStatus: status,
        verificationNotes: notes?.trim() || null,
        verificationReviewedAt: new Date(),
        verificationReviewedById: req.user.id,
      },
    });

    await prisma.notification.create({
      data: {
        userId: studentId,
        title: isVerified ? 'Student Verification Approved!' : 'Verification Update',
        message: isVerified
          ? 'Your college student verification has been approved. You now have full access to SkillSwap Campus!'
          : `Your verification status has been updated to ${status}. Notes: ${notes || 'None'}`,
        type: 'VERIFICATION_UPDATE',
        link: '/student/profile',
      },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${studentId}`).emit('verification:updated', {
        status,
        isVerified,
        notes: notes?.trim() || null,
      });
    }

    await logAudit({
      actorId: req.user.id,
      action: `STUDENT_VERIFICATION_${status}`,
      targetType: 'User',
      targetId: studentId,
      details: { notes, verifiedBy: req.user.email },
      req,
    });

    const { passwordHash: _, ...userWithoutPassword } = updated;
    return successResponse(res, `Student verification set to ${status}.`, userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

/**
 * Stream a student's verification document securely to authorized administrators.
 */
export const getStudentVerificationDocument = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, studentIdCardUrl: true, fullName: true },
    });

    if (!student || !student.studentIdCardUrl) {
      throw new NotFoundError('Verification document not found for this student.');
    }

    const filename = path.basename(student.studentIdCardUrl);
    const filePath = path.join(PRIVATE_DOCUMENTS_DIR, filename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundError('Document file not found on storage server.');
    }

    const detectedMime = validateDocumentFileContent(filePath);
    if (!detectedMime) {
      throw new BadRequestError('Corrupted or invalid document file format.');
    }

    res.setHeader('Content-Type', detectedMime);
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);

    return res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a student's verification document (retention / privacy compliance).
 */
export const deleteStudentVerificationDocument = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, studentIdCardUrl: true },
    });

    if (!student) {
      throw new NotFoundError('Student not found.');
    }

    if (student.studentIdCardUrl) {
      const filename = path.basename(student.studentIdCardUrl);
      const filePath = path.join(PRIVATE_DOCUMENTS_DIR, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.error('Failed to unlink verification document:', err);
        }
      }

      await prisma.user.update({
        where: { id: studentId },
        data: { studentIdCardUrl: null },
      });
    }

    await logAudit({
      actorId: req.user.id,
      action: 'STUDENT_VERIFICATION_DOCUMENT_DELETED',
      targetType: 'User',
      targetId: studentId,
      req,
    });

    return successResponse(res, 'Student verification document deleted successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk cleanup verification documents based on retention policy.
 */
export const cleanupVerificationDocuments = async (req, res, next) => {
  try {
    const { daysOld = 30, onlyApproved = true } = req.body || {};
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - Number(daysOld));

    const eligibleStudents = await prisma.user.findMany({
      where: {
        studentIdCardUrl: { not: null },
        ...(onlyApproved ? { verificationStatus: 'APPROVED' } : {}),
        verificationReviewedAt: { lte: cutoffDate },
      },
      select: { id: true, studentIdCardUrl: true },
    });

    let deletedCount = 0;
    for (const student of eligibleStudents) {
      if (student.studentIdCardUrl) {
        const filename = path.basename(student.studentIdCardUrl);
        const filePath = path.join(PRIVATE_DOCUMENTS_DIR, filename);
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
            deletedCount++;
          } catch (err) {
            console.error(`Failed to unlink document for student ${student.id}:`, err);
          }
        }
      }
    }

    if (eligibleStudents.length > 0) {
      await prisma.user.updateMany({
        where: { id: { in: eligibleStudents.map((s) => s.id) } },
        data: { studentIdCardUrl: null },
      });
    }

    await logAudit({
      actorId: req.user.id,
      action: 'VERIFICATION_DOCUMENTS_BULK_PURGE',
      targetType: 'System',
      targetId: 'verification_storage',
      details: { deletedCount, daysOld, onlyApproved },
      req,
    });

    return successResponse(res, `Retention cleanup complete. Purged ${deletedCount} document(s).`, {
      purgedCount: deletedCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Suspend or reactivate student account with documented reasons.
 */
export const updateStudentStatus = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { isSuspended, suspensionReason } = req.body;

    if (studentId === req.user.id) {
      throw new BadRequestError('You cannot suspend your own administrative account.');
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: studentId },
    });

    if (!targetUser) {
      throw new NotFoundError('Student not found.');
    }

    const reason = isSuspended ? suspensionReason || 'Suspended by campus administrator' : null;

    const updated = await prisma.user.update({
      where: { id: studentId },
      data: {
        isSuspended,
        suspensionReason: reason,
      },
    });

    // Notify student of status change
    await prisma.notification.create({
      data: {
        userId: studentId,
        title: isSuspended ? 'Account Suspended' : 'Account Reactivated',
        message: isSuspended
          ? `Your SkillSwap Campus account has been suspended. Reason: ${reason}`
          : 'Your SkillSwap Campus account has been reactivated. You may resume peer skill exchanges.',
        type: 'SYSTEM_ALERT',
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: isSuspended ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED',
      targetType: 'User',
      targetId: studentId,
      details: { isSuspended, suspensionReason: reason, targetEmail: targetUser.email },
      req,
    });

    const { passwordHash: _, ...userWithoutPassword } = updated;
    return successResponse(
      res,
      isSuspended ? 'Student account suspended.' : 'Student account unsuspended.',
      userWithoutPassword
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Update user role (PLATFORM_ADMIN only).
 */
export const updateRole = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { role } = req.body;

    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can modify user roles.');
    }

    const updated = await prisma.user.update({
      where: { id: studentId },
      data: { role },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'USER_ROLE_CHANGED',
      targetType: 'User',
      targetId: studentId,
      details: { newRole: role },
      req,
    });

    const { passwordHash: _, ...userWithoutPassword } = updated;
    return successResponse(res, `User role changed to ${role}.`, userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

/**
 * Filtered, paginated list of moderation reports.
 */
export const getReports = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = status ? { status: String(status) } : {};

    const [total, reports] = await Promise.all([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        include: {
          reporter: { select: { id: true, fullName: true, email: true } },
          reportedUser: { select: { id: true, fullName: true, email: true, isSuspended: true } },
          resolvedBy: { select: { id: true, fullName: true, email: true } },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return successResponse(res, 'Reports retrieved.', {
      items: reports,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        pages: Math.ceil(total / take) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Review, resolve, or dismiss moderation report with documented notes.
 */
export const updateReport = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const { status, adminNotes } = req.body;

    const existing = await prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!existing) {
      throw new NotFoundError('Report not found.');
    }

    const updated = await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        adminNotes: adminNotes?.trim() || null,
        resolvedById: ['RESOLVED', 'DISMISSED'].includes(status) ? req.user.id : null,
      },
      include: {
        reporter: { select: { fullName: true } },
        reportedUser: { select: { id: true, fullName: true, isSuspended: true } },
        resolvedBy: { select: { id: true, fullName: true } },
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: `REPORT_${status}`,
      targetType: 'Report',
      targetId: reportId,
      details: { status, adminNotes, reportedUserId: existing.reportedUserId },
      req,
    });

    return successResponse(res, `Report marked as ${status}.`, updated);
  } catch (error) {
    next(error);
  }
};

/**
 * Filtered, paginated audit records (append-only, immutable).
 */
export const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, action, targetType } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = {
      ...(action ? { action: String(action) } : {}),
      ...(targetType ? { targetType: String(targetType) } : {}),
    };

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return successResponse(res, 'Audit logs retrieved.', {
      items: logs,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        pages: Math.ceil(total / take) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all current platform and college administrators.
 */
export const getAdministrators = async (req, res, next) => {
  try {
    const admins = await prisma.user.findMany({
      where: {
        role: { in: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'] },
      },
      include: {
        profile: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const sanitized = admins.map((a) => {
      const { passwordHash: _, ...rest } = a;
      return rest;
    });

    return successResponse(res, 'Administrators retrieved.', sanitized);
  } catch (error) {
    next(error);
  }
};

/**
 * Appoint new administrator with specific role (PLATFORM_ADMIN only).
 */
export const createAdministrator = async (req, res, next) => {
  try {
    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can appoint new administrators.');
    }

    const { fullName, email, password, role, department } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    const bcrypt = (await import('bcryptjs')).default;
    const passwordHash = await bcrypt.hash(password, 10);

    let adminUser;
    if (existing) {
      // Elevate existing account
      adminUser = await prisma.user.update({
        where: { id: existing.id },
        data: {
          role,
          isVerified: true,
          verificationStatus: 'APPROVED',
          isSuspended: false,
        },
        include: { profile: true },
      });
    } else {
      adminUser = await prisma.user.create({
        data: {
          fullName: fullName.trim(),
          email: normalizedEmail,
          passwordHash,
          role,
          isVerified: true,
          verificationStatus: 'APPROVED',
          collegeId: `ADM-${Date.now().toString().slice(-4)}`,
          profile: {
            create: {
              department: department.trim(),
              year: 'Faculty / Administration',
              bio: `Campus administrator for ${department}.`,
            },
          },
        },
        include: { profile: true },
      });
    }

    await logAudit({
      actorId: req.user.id,
      action: 'ADMINISTRATOR_APPOINTED',
      targetType: 'User',
      targetId: adminUser.id,
      details: { role, department, email: normalizedEmail },
      req,
    });

    const { passwordHash: _, ...userWithoutPassword } = adminUser;
    return successResponse(res, 'Administrator appointed successfully.', userWithoutPassword, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update an administrator's role (PLATFORM_ADMIN only).
 */
export const updateAdminRole = async (req, res, next) => {
  try {
    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can modify administrator roles.');
    }

    const { adminId } = req.params;
    const { role } = req.body;

    const targetAdmin = await prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!targetAdmin) {
      throw new NotFoundError('Administrator account not found.');
    }

    // Safety check: protect last PLATFORM_ADMIN
    if (targetAdmin.role === 'PLATFORM_ADMIN' && role !== 'PLATFORM_ADMIN') {
      const platformAdminCount = await prisma.user.count({
        where: { role: 'PLATFORM_ADMIN' },
      });
      if (platformAdminCount <= 1) {
        throw new BadRequestError('Cannot reassign the only Platform Administrator account.');
      }
    }

    const updated = await prisma.user.update({
      where: { id: adminId },
      data: { role },
      include: { profile: true },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'ADMINISTRATOR_ROLE_UPDATED',
      targetType: 'User',
      targetId: adminId,
      details: { previousRole: targetAdmin.role, newRole: role, targetEmail: targetAdmin.email },
      req,
    });

    const { passwordHash: _, ...userWithoutPassword } = updated;
    return successResponse(res, `Administrator role updated to ${role}.`, userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

/**
 * Revoke administrator privileges, demoting account back to Student (PLATFORM_ADMIN only).
 */
export const removeAdministrator = async (req, res, next) => {
  try {
    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can revoke administrative privileges.');
    }

    const { adminId } = req.params;

    if (adminId === req.user.id) {
      throw new BadRequestError('You cannot revoke your own administrator account.');
    }

    const target = await prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!target) {
      throw new NotFoundError('Administrator account not found.');
    }

    if (target.role === 'PLATFORM_ADMIN') {
      const platformAdminCount = await prisma.user.count({
        where: { role: 'PLATFORM_ADMIN' },
      });
      if (platformAdminCount <= 1) {
        throw new BadRequestError('Cannot revoke the only Platform Administrator account.');
      }
    }

    const updated = await prisma.user.update({
      where: { id: adminId },
      data: { role: 'STUDENT' },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'ADMINISTRATOR_REVOKED',
      targetType: 'User',
      targetId: adminId,
      details: { previousRole: target.role, email: target.email },
      req,
    });

    return successResponse(res, `Administrator privileges for ${target.fullName} revoked.`);
  } catch (error) {
    next(error);
  }
};

/**
 * Transfer operational governance to college management without application rebuilding.
 */
export const transferOwnership = async (req, res, next) => {
  try {
    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can transfer operational platform governance.');
    }

    const { targetAdminEmail, operationalMode, collegeEntity, notes } = req.body;
    const settings = await transferOperationalOwnership(
      { targetAdminEmail, operationalMode, collegeEntity, notes },
      req.user.id,
      req
    );

    return successResponse(res, 'Operational governance transferred successfully.', settings);
  } catch (error) {
    next(error);
  }
};

/**
 * Platform health, telemetry, database connection, and pgvector diagnostics.
 */
export const getPlatformHealth = async (req, res, next) => {
  try {
    const startTime = Date.now();
    // Test active PostgreSQL connection
    await prisma.$queryRawUnsafe('SELECT 1;');
    const latencyMs = Date.now() - startTime;

    const [
      pgVectorActive,
      totalUsers,
      totalStudents,
      totalAdmins,
      totalCategories,
      totalSkills,
      totalUserSkills,
      totalExchangeRequests,
      totalMessages,
      totalReports,
      totalAuditLogs,
    ] = await Promise.all([
      isPgVectorAvailable(prisma),
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: { in: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'] } } }),
      prisma.skillCategory.count(),
      prisma.skill.count(),
      prisma.userSkill.count(),
      prisma.exchangeRequest.count(),
      prisma.message.count(),
      prisma.report.count(),
      prisma.auditLog.count(),
    ]);

    const mem = process.memoryUsage();
    const aiInfo = getProviderInfo();

    return successResponse(res, 'Platform health diagnostics retrieved.', {
      database: {
        status: 'CONNECTED',
        engine: 'PostgreSQL 16',
        latencyMs,
        pgvector: {
          supported: pgVectorActive,
          mode: pgVectorActive ? 'native_pgvector' : 'in_memory_cosine_fallback',
          dimension: 128,
        },
      },
      aiEngine: {
        ...aiInfo,
        status: 'OPERATIONAL',
        dimensions: 128,
      },
      system: {
        uptimeSeconds: Math.floor(process.uptime()),
        uptimeFormatted: `${Math.floor(process.uptime() / 3600)}h ${Math.floor((process.uptime() % 3600) / 60)}m`,
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
          rssMb: Math.round(mem.rss / 1024 / 1024),
        },
      },
      databaseCounts: {
        totalUsers,
        totalStudents,
        totalAdmins,
        totalCategories,
        totalSkills,
        totalUserSkills,
        totalExchangeRequests,
        totalMessages,
        totalReports,
        totalAuditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Retrieve platform governance and college settings.
 */
export const getSettings = async (req, res, next) => {
  try {
    const settings = await getPlatformSettings();
    return successResponse(res, 'Platform settings retrieved.', settings);
  } catch (error) {
    next(error);
  }
};

/**
 * Update platform governance and college settings (PLATFORM_ADMIN only).
 */
export const updateSettings = async (req, res, next) => {
  try {
    if (req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('Only Platform Administrators can modify platform settings.');
    }

    const updated = await updatePlatformSettings(req.body, req.user.id, req);
    return successResponse(res, 'Platform settings updated successfully.', updated);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all skills in catalog with real campus statistics for moderation.
 */
export const getAdminSkills = async (req, res, next) => {
  try {
    const { categoryId, q } = req.query;

    const where = {
      ...(categoryId ? { categoryId: String(categoryId) } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: String(q), mode: 'insensitive' } },
              { description: { contains: String(q), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skills = await prisma.skill.findMany({
      where,
      include: {
        category: true,
        userSkills: {
          include: {
            profile: {
              include: {
                user: { select: { id: true, fullName: true, email: true, isSuspended: true } },
              },
            },
          },
        },
        _count: {
          select: {
            userSkills: true,
            requestsWanted: true,
            requestsOffered: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const formatted = skills.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      categoryId: s.categoryId,
      categoryName: s.category.name,
      hasEmbedding: Boolean(s.embedding),
      offeredCount: s.userSkills.filter((us) => us.type === 'TEACH').length,
      wantedCount: s.userSkills.filter((us) => us.type === 'LEARN').length,
      totalListings: s._count.userSkills,
      activeRequests: s._count.requestsWanted + s._count.requestsOffered,
      userListings: s.userSkills.map((us) => ({
        id: us.id,
        type: us.type,
        proficiency: us.proficiency,
        description: us.description,
        studentId: us.profile.user.id,
        studentName: us.profile.user.fullName,
        studentEmail: us.profile.user.email,
        isSuspended: us.profile.user.isSuspended,
      })),
    }));

    return successResponse(res, 'Admin skills catalog retrieved.', formatted);
  } catch (error) {
    next(error);
  }
};

/**
 * Moderate / remove a student's user skill listing (PLATFORM_ADMIN, COLLEGE_ADMIN).
 */
export const removeUserSkill = async (req, res, next) => {
  try {
    const { userSkillId } = req.params;

    const existing = await prisma.userSkill.findUnique({
      where: { id: userSkillId },
      include: {
        skill: true,
        profile: { include: { user: true } },
      },
    });

    if (!existing) {
      throw new NotFoundError('Student skill listing not found.');
    }

    await prisma.userSkill.delete({
      where: { id: userSkillId },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'USER_SKILL_MODERATED',
      targetType: 'UserSkill',
      targetId: userSkillId,
      details: {
        skillName: existing.skill.name,
        studentEmail: existing.profile.user.email,
        studentId: existing.profile.user.id,
      },
      req,
    });

    return successResponse(res, 'Student skill listing removed successfully.');
  } catch (error) {
    next(error);
  }
};

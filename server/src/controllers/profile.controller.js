import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';
import { PRIVATE_DOCUMENTS_DIR, validateDocumentFileContent } from '../middlewares/verificationUpload.middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, '../../uploads/avatars');

export const updateProfileSchema = {
  body: z.object({
    department: z.string().min(2).optional(),
    year: z.string().min(1).optional(),
    bio: z.string().max(1000).optional(),
    avatarUrl: z.string().optional(),
    availability: z.string().max(255).optional(),
    contactPreference: z.string().max(255).optional(),
  }),
};

export const reportUserSchema = {
  body: z.object({
    reportedUserId: z.string().uuid(),
    reason: z.string().min(3, 'Reason must be at least 3 characters'),
    details: z.string().max(1000).optional(),
  }),
};

export const getMyProfile = async (req, res, next) => {
  try {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            collegeId: true,
            collegeName: true,
            role: true,
            isVerified: true,
            isEmailVerified: true,
            verificationStatus: true,
            verificationNotes: true,
            verificationSubmittedAt: true,
            verificationReviewedAt: true,
            studentIdCardUrl: true,
            createdAt: true,
          },
        },
        skills: {
          include: {
            skill: {
              include: { category: true },
            },
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundError('Student profile not found.');
    }

    const hasVerificationDocument = Boolean(profile.user.studentIdCardUrl);
    const { studentIdCardUrl: _, ...userClean } = profile.user;
    const sanitizedProfile = {
      ...profile,
      user: {
        ...userClean,
        hasVerificationDocument,
      },
    };

    return successResponse(res, 'Profile retrieved.', sanitizedProfile);
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const { department, year, bio, avatarUrl, availability, contactPreference } = req.body;

    const profile = await prisma.studentProfile.update({
      where: { userId: req.user.id },
      data: {
        ...(department && { department: department.trim() }),
        ...(year && { year: year.trim() }),
        ...(bio !== undefined && { bio: bio.trim() }),
        ...(avatarUrl !== undefined && { avatarUrl: avatarUrl.trim() }),
        ...(availability !== undefined && { availability: availability.trim() }),
        ...(contactPreference !== undefined && { contactPreference: contactPreference.trim() }),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            isVerified: true,
            role: true,
          },
        },
        skills: {
          include: {
            skill: {
              include: { category: true },
            },
          },
        },
      },
    });

    return successResponse(res, 'Profile updated successfully.', profile);
  } catch (error) {
    next(error);
  }
};

export const getStudentPublicProfile = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    // Check if the student exists and is not suspended
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        profile: {
          include: {
            skills: {
              include: {
                skill: {
                  include: { category: true },
                },
              },
            },
          },
        },
        feedbacksReceived: {
          include: {
            author: { select: { fullName: true } },
            skill: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!student || student.isSuspended) {
      throw new NotFoundError('Student profile not found or unavailable.');
    }

    // Check if viewing user has blocked or is blocked by this student
    if (req.user) {
      const isBlocked = await prisma.blockedUser.findFirst({
        where: {
          OR: [
            { blockerId: req.user.id, blockedId: studentId },
            { blockerId: studentId, blockedId: req.user.id },
          ],
        },
      });
      if (isBlocked) {
        throw new NotFoundError('Student profile is unavailable.');
      }
    }

    // Public sanitized representation (do NOT leak sensitive contact info)
    const publicData = {
      id: student.id,
      fullName: student.fullName,
      role: student.role,
      isVerified: student.isVerified,
      createdAt: student.createdAt,
      profile: student.profile
        ? {
            id: student.profile.id,
            department: student.profile.department,
            year: student.profile.year,
            bio: student.profile.bio,
            avatarUrl: student.profile.avatarUrl,
            availability: student.profile.availability,
            karmaScore: student.profile.karmaScore,
            totalExchanges: student.profile.totalExchanges,
            skills: student.profile.skills.map((s) => ({
              id: s.id,
              skillId: s.skillId,
              name: s.skill.name,
              category: s.skill.category.name,
              type: s.type, // TEACH or LEARN
              proficiency: s.proficiency,
              description: s.description,
            })),
          }
        : null,
      recentFeedback: student.feedbacksReceived.map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        authorName: f.author.fullName,
        skillName: f.skill?.name,
        createdAt: f.createdAt,
      })),
    };

    return successResponse(res, 'Student public profile retrieved.', publicData);
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req, res, next) => {
  try {
    const { targetUserId } = req.params;
    if (targetUserId === req.user.id) {
      throw new BadRequestError('You cannot block yourself.');
    }

    await prisma.blockedUser.upsert({
      where: {
        blockerId_blockedId: {
          blockerId: req.user.id,
          blockedId: targetUserId,
        },
      },
      update: {},
      create: {
        blockerId: req.user.id,
        blockedId: targetUserId,
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'USER_BLOCKED',
      targetType: 'User',
      targetId: targetUserId,
      req,
    });

    return successResponse(res, 'User blocked successfully.');
  } catch (error) {
    next(error);
  }
};

export const unblockUser = async (req, res, next) => {
  try {
    const { targetUserId } = req.params;

    await prisma.blockedUser.deleteMany({
      where: {
        blockerId: req.user.id,
        blockedId: targetUserId,
      },
    });

    return successResponse(res, 'User unblocked successfully.');
  } catch (error) {
    next(error);
  }
};

export const reportUser = async (req, res, next) => {
  try {
    const { reportedUserId, reason, details } = req.body;
    if (reportedUserId === req.user.id) {
      throw new BadRequestError('You cannot report yourself.');
    }

    const report = await prisma.report.create({
      data: {
        reporterId: req.user.id,
        reportedUserId,
        reason,
        details: details || null,
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'USER_REPORTED',
      targetType: 'Report',
      targetId: report.id,
      details: { reportedUserId, reason },
      req,
    });

    return successResponse(res, 'Report submitted successfully. Campus moderators will review it shortly.', report, 201);
  } catch (error) {
    next(error);
  }
};

export const getBlockedUsers = async (req, res, next) => {
  try {
    const blocks = await prisma.blockedUser.findMany({
      where: { blockerId: req.user.id },
      include: {
        blocked: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: { select: { department: true, year: true } },
          },
        },
      },
    });

    return successResponse(res, 'Blocked users list.', blocks);
  } catch (error) {
    next(error);
  }
};

export const deactivateMyAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Check if there are active exchange requests
    const activeExchanges = await prisma.exchangeRequest.count({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
    });

    if (activeExchanges > 0) {
      throw new BadRequestError(
        'Cannot deactivate account while you have active or pending skill exchanges. Please complete or cancel them first.'
      );
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    await logAudit({
      actorId: userId,
      action: 'USER_ACCOUNT_DEACTIVATED',
      targetType: 'User',
      targetId: userId,
      req,
    });

    return successResponse(res, 'Account and student profile successfully deactivated.');
  } catch (error) {
    next(error);
  }
};

/**
 * Upload student display picture (DP) / avatar
 * Supports multipart/form-data upload or base64 JSON payload
 */
export const uploadAvatar = async (req, res, next) => {
  try {
    const userId = req.user.id;
    let avatarUrl = '';

    if (req.file) {
      avatarUrl = `/uploads/avatars/${req.file.filename}`;
    } else if (req.body?.avatarBase64) {
      const match = req.body.avatarBase64.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
      if (!match) {
        throw new BadRequestError('Invalid image data. Only JPEG, PNG, or WebP base64 images are supported.');
      }
      const ext = match[1] === 'jpeg' ? '.jpg' : `.${match[1]}`;
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        throw new BadRequestError('Avatar image must be smaller than 5 MB.');
      }

      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const filename = `avatar-${userId.slice(0, 8)}-${Date.now()}-${Math.round(Math.random() * 1e4)}${ext}`;
      fs.writeFileSync(path.join(uploadDir, filename), buffer);
      avatarUrl = `/uploads/avatars/${filename}`;
    } else {
      throw new BadRequestError('No avatar image file or base64 data provided.');
    }

    // Remove prior uploaded image if local file exists
    const currentProfile = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { avatarUrl: true },
    });

    if (currentProfile?.avatarUrl && currentProfile.avatarUrl.startsWith('/uploads/avatars/')) {
      const oldFilename = path.basename(currentProfile.avatarUrl);
      const oldPath = path.join(uploadDir, oldFilename);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // non-critical cleanup failure
        }
      }
    }

    // Update database record
    const updated = await prisma.studentProfile.update({
      where: { userId },
      data: { avatarUrl },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return successResponse(res, 'Profile avatar uploaded successfully.', {
      avatarUrl,
      profile: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Remove student profile picture
 */
export const deleteAvatar = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const currentProfile = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { avatarUrl: true },
    });

    if (currentProfile?.avatarUrl && currentProfile.avatarUrl.startsWith('/uploads/avatars/')) {
      const oldFilename = path.basename(currentProfile.avatarUrl);
      const oldPath = path.join(uploadDir, oldFilename);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // ignore
        }
      }
    }

    await prisma.studentProfile.update({
      where: { userId },
      data: { avatarUrl: null },
    });

    return successResponse(res, 'Profile picture removed successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * Upload or resubmit verification document (student ID, enrollment document).
 */
export const uploadVerificationDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new BadRequestError('Verification document file is required.');
    }

    const detectedMime = validateDocumentFileContent(req.file.path);
    if (!detectedMime) {
      if (fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      throw new BadRequestError('Invalid or corrupted document. Only valid JPEG, PNG, WebP, and PDF files are accepted.');
    }

    const { collegeName, collegeId } = req.body || {};

    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, studentIdCardUrl: true },
    });

    if (!currentUser) {
      if (fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      throw new NotFoundError('User not found.');
    }

    // Unlink old document if present
    if (currentUser.studentIdCardUrl) {
      const oldFilename = path.basename(currentUser.studentIdCardUrl);
      const oldPath = path.join(PRIVATE_DOCUMENTS_DIR, oldFilename);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch (err) {
          console.error('Failed to unlink old document:', err);
        }
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        studentIdCardUrl: req.file.filename,
        isVerified: false,
        verificationStatus: 'PENDING',
        verificationSubmittedAt: new Date(),
        verificationNotes: null,
        ...(collegeName ? { collegeName: collegeName.trim() } : {}),
        ...(collegeId ? { collegeId: collegeId.trim() } : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        collegeId: true,
        collegeName: true,
        role: true,
        isVerified: true,
        verificationStatus: true,
        verificationSubmittedAt: true,
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'STUDENT_VERIFICATION_DOCUMENT_SUBMITTED',
      targetType: 'User',
      targetId: req.user.id,
      req,
    });

    return successResponse(res, 'Verification document submitted successfully. An administrator will review your enrollment.', {
      ...updatedUser,
      hasVerificationDocument: true,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    next(error);
  }
};

/**
 * Securely stream student's own verification document.
 */
export const getMyVerificationDocument = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { studentIdCardUrl: true },
    });

    if (!user || !user.studentIdCardUrl) {
      throw new NotFoundError('No verification document found on your account.');
    }

    const filename = path.basename(user.studentIdCardUrl);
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


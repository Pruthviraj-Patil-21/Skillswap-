import fs from 'fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, UnauthorizedError, ConflictError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';
import { env } from '../config/env.js';
import { verifyCollegeMembership, getCollegeVerificationConfig } from '../services/verification.service.js';
import { validateDocumentFileContent } from '../middlewares/verificationUpload.middleware.js';

export const registerSchema = {
  body: z.object({
    fullName: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Valid email address required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    department: z.string().min(2, 'Department is required'),
    year: z.string().min(1, 'Year of study is required'),
    collegeName: z.string().optional(),
    collegeId: z.string().optional(),
    avatarUrl: z.string().optional(),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().email('Valid email required'),
    password: z.string().min(1, 'Password is required'),
  }),
};

export const getCollegeConfig = async (req, res, next) => {
  try {
    const config = getCollegeVerificationConfig();
    return successResponse(res, 'College configuration retrieved.', config);
  } catch (error) {
    next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    const { fullName, email, password, department, year, collegeName, collegeId, avatarUrl } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // Validate uploaded verification document if attached
    let studentIdCardUrl = null;
    let verificationSubmittedAt = null;

    if (req.file) {
      const detectedMime = validateDocumentFileContent(req.file.path);
      if (!detectedMime) {
        try { fs.unlinkSync(req.file.path); } catch {}
        throw new BadRequestError('Invalid document content. Uploaded file does not match an authentic image or PDF.');
      }
      studentIdCardUrl = req.file.filename;
      verificationSubmittedAt = new Date();
    }

    // Verify college membership using configurable institution criteria
    const { isVerified, verificationStatus, verificationNotes } = verifyCollegeMembership({
      email: normalizedEmail,
      collegeId,
    });

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch {}
      }
      throw new ConflictError('An account with this email address already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        collegeName: collegeName?.trim() || env.COLLEGE_NAME,
        collegeId: collegeId?.trim() || null,
        studentIdCardUrl,
        verificationSubmittedAt,
        isVerified,
        verificationStatus,
        verificationNotes,
        isEmailVerified: true,
        profile: {
          create: {
            department: department.trim(),
            year: year.trim(),
            bio: `Hello! I am a student in ${department} (${year}). Excited to swap skills on campus!`,
            avatarUrl: avatarUrl?.trim() || null,
            karmaScore: 5.0,
            totalExchanges: 0,
          },
        },
      },
      include: {
        profile: true,
      },
    });

    // Create welcome notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to SkillSwap Campus!',
        message: !user.isVerified
          ? 'Your account is pending college verification. You will be notified once an administrator reviews your enrollment credentials.'
          : 'Your account is ready! Start exploring skills and connecting with peers.',
        type: 'SYSTEM_ALERT',
        link: '/student',
      },
    });

    await logAudit({
      actorId: user.id,
      action: 'USER_REGISTERED',
      targetType: 'User',
      targetId: user.id,
      details: { email: user.email, department, year },
      req,
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'skillswap_default_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const { passwordHash: _, ...userWithoutPassword } = user;

    return successResponse(
      res,
      'Registration successful.',
      { user: userWithoutPassword, token },
      201
    );
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch {}
    }
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: true },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    if (user.isSuspended) {
      throw new UnauthorizedError(`Account suspended: ${user.suspensionReason || 'Contact campus administration.'}`);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'skillswap_default_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const { passwordHash: _, ...userWithoutPassword } = user;

    await logAudit({
      actorId: user.id,
      action: 'USER_LOGIN',
      targetType: 'User',
      targetId: user.id,
      req,
    });

    return successResponse(res, 'Login successful.', {
      user: userWithoutPassword,
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        profile: {
          include: {
            skills: {
              include: { skill: { include: { category: true } } },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found.');
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return successResponse(res, 'Current user retrieved.', userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      // Return success to avoid email enumeration
      return successResponse(res, 'If your email is registered, you will receive password reset instructions.');
    }

    // Generate a reset token
    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expires = new Date(Date.now() + 3600000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: expires,
      },
    });

    await logAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      targetType: 'User',
      targetId: user.id,
      req,
    });

    return successResponse(res, 'Password reset initiated. In development mode, the reset token is provided in response.', {
      resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || newPassword.length < 6) {
      throw new BadRequestError('Valid reset token and password (at least 6 characters) required.');
    }

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      throw new BadRequestError('Password reset token is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    await logAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      targetType: 'User',
      targetId: user.id,
      req,
    });

    return successResponse(res, 'Password successfully reset. You may now log in.');
  } catch (error) {
    next(error);
  }
};

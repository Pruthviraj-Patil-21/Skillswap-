import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

export const authenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      throw new UnauthorizedError('Authentication token required. Please log in.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'skillswap_default_secret');

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        profile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('User account associated with token no longer exists.');
    }

    if (user.isSuspended) {
      throw new ForbiddenError(`Your account has been suspended: ${user.suspensionReason || 'Violation of campus community guidelines.'}`);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Ensures user is verified before allowing access to student interaction workflows
 */
export const requireVerified = (req, res, next) => {
  if (!req.user) {
    return next(new UnauthorizedError('Please authenticate first.'));
  }

  // Admins bypass verification checks
  if (['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'].includes(req.user.role)) {
    return next();
  }

  if (!req.user.isVerified || req.user.verificationStatus !== 'APPROVED') {
    const isRejected = req.user.verificationStatus === 'REJECTED';
    const msg = isRejected
      ? `Your student verification was rejected: ${req.user.verificationNotes || 'Invalid or unverified institutional credentials.'} Please resubmit your enrollment documents.`
      : 'Your student account is pending college verification. You will be notified once an administrator verifies your student status.';
    return next(new ForbiddenError(msg));
  }

  next();
};

export const optionalAuthenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'skillswap_default_secret');
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        profile: true,
      },
    });

    if (user && !user.isSuspended) {
      req.user = user;
    }
  } catch (error) {
    // Ignore invalid token on optional auth
  }
  next();
};


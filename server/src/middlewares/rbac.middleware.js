import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError(`Access denied. Role '${req.user.role}' is not authorized to perform this action.`));
    }

    next();
  };
};

export const requireRoles = authorize;


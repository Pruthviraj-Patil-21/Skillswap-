import { AppError } from '../utils/errors.js';
import { errorResponse } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.error('[Error Details]:', err);
  }

  if (err instanceof AppError) {
    return errorResponse(res, err.message, err.statusCode, err.errors);
  }

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const fields = err.meta?.target ? ` (${err.meta.target.join(', ')})` : '';
    return errorResponse(res, `A duplicate record already exists${fields}.`, 409);
  }

  // Prisma foreign key constraint violation
  if (err.code === 'P2003') {
    return errorResponse(res, 'Foreign key constraint violation: referenced record does not exist or has active dependencies.', 400);
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return errorResponse(res, 'Record not found in database.', 404);
  }

  // Zod validation error fallback
  if (err.name === 'ZodError') {
    return errorResponse(res, 'Request validation failed.', 400, err.errors);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 'Invalid authentication token.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Authentication token has expired. Please log in again.', 401);
  }

  // Default server error
  return errorResponse(
    res,
    process.env.NODE_ENV === 'production' ? 'An internal server error occurred.' : err.message || 'Internal Server Error',
    500
  );
};

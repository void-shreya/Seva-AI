import { ZodError } from 'zod';
import env from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ZodError) {
    return sendError(res, {
      statusCode: 400,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, {
      statusCode: 413,
      message: 'Uploaded file exceeds the maximum allowed size limit.',
      code: 'FILE_TOO_LARGE',
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      path: req.originalUrl,
      method: req.method,
      error: err.message,
      code,
    });
  }

  return sendError(res, {
    statusCode,
    message: statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected internal error occurred.'
      : err.message || 'An error occurred.',
    code,
    details: err.details,
  });
}

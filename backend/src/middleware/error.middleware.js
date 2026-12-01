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
  const safePublicMessages = {
    DATABASE_SCHEMA_NOT_READY:
      'The Supabase database tables are not ready. Run database/schema.sql in the Supabase SQL Editor, then reload the schema cache.',
    SUPABASE_NOT_CONFIGURED:
      'The database service is not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the backend deployment settings.',
    AGENT_AUTH_FAILED:
      'The AI agent service credentials do not match. Set the same AGENT_SERVICE_SECRET on the backend and agent deployments.',
    AGENT_SERVICE_UNAVAILABLE:
      'The AI agent service is waking up or unavailable. Please retry in a minute; if it continues, check the agent service deployment and URL.',
  };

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
    message: safePublicMessages[code] || (statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected internal error occurred.'
      : err.message || 'An error occurred.'),
    code,
    details: err.details,
  });
}

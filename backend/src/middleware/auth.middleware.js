import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

/**
 * Verifies the Bearer JWT token and attaches req.user derived exclusively from
 * verified token claims. Never trusts user IDs supplied in request payloads.
 */
export function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return sendError(res, {
      statusCode: 401,
      message: 'Authentication required. Please provide a valid Bearer token.',
      code: 'UNAUTHORIZED',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendError(res, {
      statusCode: 401,
      message: 'Authentication token is missing.',
      code: 'UNAUTHORIZED',
    });
  }

  if (!env.jwtSecret) {
    return sendError(res, {
      statusCode: 500,
      message: 'Server authentication is not properly configured.',
      code: 'AUTH_CONFIG_ERROR',
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded || !decoded.sub) {
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid token claims.',
        code: 'INVALID_TOKEN',
      });
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || 'citizen',
    };
    return next();
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return sendError(res, {
      statusCode: 401,
      message: isExpired ? 'Session expired. Please log in again.' : 'Invalid authentication token.',
      code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
    });
  }
}

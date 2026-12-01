import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { supabaseService } from '../services/supabase.service.js';

const BCRYPT_ROUNDS = 12;

function signAuthToken(user) {
  if (!env.jwtSecret) {
    throw new AppError('Server JWT configuration missing', 500, 'AUTH_CONFIG_ERROR');
  }
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role || 'citizen',
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function createAuthController(db = supabaseService) {
  return {
    async register(req, res, next) {
      try {
        const { fullName, email, password, preferredLanguage } = req.body;

        const existing = await db.findUserByEmail(email);
        if (existing) {
          throw new AppError('An account with this email already exists.', 409, 'DUPLICATE_EMAIL');
        }

        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const user = await db.createUser({
          fullName,
          email,
          passwordHash,
          preferredLanguage,
        });

        const token = signAuthToken(user);

        return sendSuccess(res, {
          statusCode: 201,
          message: 'Account registered successfully.',
          data: {
            token,
            user: {
              id: user.id,
              fullName: user.full_name,
              email: user.email,
              role: user.role,
              preferredLanguage: user.preferred_language,
              createdAt: user.created_at,
            },
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    async login(req, res, next) {
      try {
        const { email, password } = req.body;
        const user = await db.findUserByEmail(email);

        if (!user || !user.is_active) {
          throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
        }

        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
          throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
        }

        await db.updateLastLogin(user.id);
        const token = signAuthToken(user);

        return sendSuccess(res, {
          statusCode: 200,
          message: 'Logged in successfully.',
          data: {
            token,
            user: {
              id: user.id,
              fullName: user.full_name,
              email: user.email,
              role: user.role,
              preferredLanguage: user.preferred_language,
            },
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    async me(req, res, next) {
      try {
        const user = await db.findUserById(req.user.id);
        if (!user) {
          throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
        }

        return sendSuccess(res, {
          statusCode: 200,
          message: 'Authenticated user retrieved.',
          data: {
            user: {
              id: user.id,
              fullName: user.full_name,
              email: user.email,
              role: user.role,
              preferredLanguage: user.preferred_language,
              createdAt: user.created_at,
              lastLoginAt: user.last_login_at,
            },
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    async logout(req, res) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Logged out successfully.',
        data: { loggedOut: true },
      });
    },
  };
}

import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { supabaseService } from '../services/supabase.service.js';

export function createSchemeController(db = supabaseService) {
  return {
    async listSchemes(req, res, next) {
      try {
        const { category, state, level, q, limit } = req.query;
        const schemes = await db.listSchemes({
          category,
          state,
          level,
          q,
          limit: limit ? Math.min(Number(limit), 100) : 50,
        });
        return sendSuccess(res, {
          message: 'Government schemes retrieved.',
          data: { schemes },
          meta: { count: schemes.length },
        });
      } catch (err) {
        return next(err);
      }
    },

    async searchSchemes(req, res, next) {
      try {
        const { q, state, category, level } = req.query;
        const schemes = await db.listSchemes({ q, state, category, level, limit: 50 });
        return sendSuccess(res, {
          message: schemes.length ? 'Matching schemes found.' : 'No matching schemes found in registry.',
          data: { schemes },
          meta: { count: schemes.length },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getSchemeById(req, res, next) {
      try {
        const scheme = await db.getSchemeById(req.params.schemeId);
        if (!scheme) {
          throw new AppError('Scheme not found.', 404, 'SCHEME_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Scheme details retrieved.',
          data: { scheme },
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

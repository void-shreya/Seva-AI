import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { supabaseService } from '../services/supabase.service.js';

function formatProfileResponse(result) {
  const { user, profile } = result;
  return {
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      preferredLanguage: user.preferred_language,
      createdAt: user.created_at,
    },
    profile: profile
      ? {
          state: profile.state,
          district: profile.district,
          age: profile.age,
          gender: profile.gender,
          educationLevel: profile.education_level,
          employmentCategory: profile.employment_category,
          annualFamilyIncome: profile.annual_family_income,
          socialCategory: profile.social_category,
          isStudent: profile.is_student,
          isFarmer: profile.is_farmer,
          isBpl: profile.is_bpl,
          hasDisability: profile.has_disability,
          familySize: profile.family_size,
          additionalAttributes: profile.additional_attributes || {},
          updatedAt: profile.updated_at,
        }
      : null,
  };
}

export function createUserController(db = supabaseService) {
  return {
    async getProfile(req, res, next) {
      try {
        const result = await db.getUserProfile(req.user.id);
        if (!result) {
          throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'User profile retrieved.',
          data: formatProfileResponse(result),
        });
      } catch (err) {
        return next(err);
      }
    },

    async updateProfile(req, res, next) {
      try {
        const updated = await db.updateUserProfile(req.user.id, req.body);
        if (!updated) {
          throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Profile updated successfully.',
          data: formatProfileResponse(updated),
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

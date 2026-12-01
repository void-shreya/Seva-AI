import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters'),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().optional(),
    preferredLanguage: z.enum(['en', 'hi']).optional().default('en'),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
  state: z.string().trim().max(100).nullable().optional(),
  district: z.string().trim().max(100).nullable().optional(),
  age: z.number().int().min(0).max(120).nullable().optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).nullable().optional(),
  educationLevel: z.string().trim().max(100).nullable().optional(),
  employmentCategory: z.string().trim().max(100).nullable().optional(),
  annualFamilyIncome: z.number().min(0).max(1000000000).nullable().optional(),
  socialCategory: z.string().trim().max(50).nullable().optional(),
  isStudent: z.boolean().nullable().optional(),
  isFarmer: z.boolean().nullable().optional(),
  isBpl: z.boolean().nullable().optional(),
  hasDisability: z.boolean().nullable().optional(),
  familySize: z.number().int().min(1).max(50).nullable().optional(),
  additionalAttributes: z.record(z.any()).optional(),
});

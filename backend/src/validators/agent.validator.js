import { z } from 'zod';

export const createSessionSchema = z.object({
  goal: z.string().trim().min(5, 'Please describe your goal in at least 5 characters').max(1000),
  language: z.enum(['en', 'hi']).optional().default('en'),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
});

export const executeSessionSchema = z.object({
  mode: z
    .enum(['plan_or_run', 'execute_plan', 'continue_clarification', 'resume_approval'])
    .optional()
    .default('plan_or_run'),
  userReply: z.string().trim().max(1500).optional(),
  approvePlan: z.boolean().optional().default(false),
  planSteps: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        agent: z.string(),
        description: z.string().optional().default(''),
        status: z.enum(['pending', 'running', 'completed', 'failed', 'skipped']).optional(),
        enabled: z.boolean().optional().default(true),
      })
    )
    .optional(),
});

export const updatePlanSchema = z.object({
  steps: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      agent: z.string(),
      description: z.string().optional().default(''),
      status: z.enum(['pending', 'running', 'completed', 'failed', 'skipped']).optional(),
      enabled: z.boolean().optional().default(true),
    })
  ),
});

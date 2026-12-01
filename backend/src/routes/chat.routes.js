import { Router } from 'express';
import { z } from 'zod';
import { createChatController } from '../controllers/chat.controller.js';
import { publicChatLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const chatMessageSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a message').max(1200),
  language: z.enum(['auto', 'en', 'hinglish', 'hi']).optional().default('auto'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

export function createChatRouter(agentClient) {
  const router = Router();
  const controller = createChatController(agentClient);

  router.post('/', publicChatLimiter, validate(chatMessageSchema), controller.sendMessage);

  return router;
}

import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

export function createAuthRouter(db) {
  const router = Router();
  const controller = createAuthController(db);

  router.post('/register', authLimiter, validate(registerSchema), controller.register);
  router.post('/login', authLimiter, validate(loginSchema), controller.login);
  router.get('/me', authenticateJWT, controller.me);
  router.post('/logout', authenticateJWT, controller.logout);

  return router;
}

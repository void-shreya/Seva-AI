import { Router } from 'express';
import { createUserController } from '../controllers/user.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateProfileSchema } from '../validators/auth.validator.js';

export function createUserRouter(db) {
  const router = Router();
  const controller = createUserController(db);

  router.use(authenticateJWT);
  router.get('/profile', controller.getProfile);
  router.put('/profile', validate(updateProfileSchema), controller.updateProfile);

  return router;
}

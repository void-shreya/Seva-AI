import { Router } from 'express';
import { z } from 'zod';
import { createSchemeController } from '../controllers/scheme.controller.js';
import { validate } from '../middleware/validate.middleware.js';

const schemeIdParamSchema = z.object({
  schemeId: z.string().uuid('Invalid scheme ID format'),
});

export function createSchemeRouter(db) {
  const router = Router();
  const controller = createSchemeController(db);

  router.get('/', controller.listSchemes);
  router.get('/search', controller.searchSchemes);
  router.get('/:schemeId', validate(schemeIdParamSchema, 'params'), controller.getSchemeById);

  return router;
}

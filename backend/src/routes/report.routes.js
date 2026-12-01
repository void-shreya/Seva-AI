import { Router } from 'express';
import { z } from 'zod';
import { createReportController } from '../controllers/report.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const reportIdParamSchema = z.object({
  reportId: z.string().uuid('Invalid report ID format'),
});

export function createReportRouter(db) {
  const router = Router();
  const controller = createReportController(db);

  router.use(authenticateJWT);
  router.get('/', controller.list);
  router.get('/:reportId', validate(reportIdParamSchema, 'params'), controller.getById);

  return router;
}

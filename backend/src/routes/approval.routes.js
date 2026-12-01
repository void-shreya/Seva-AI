import { Router } from 'express';
import { createApprovalController } from '../controllers/approval.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { approvalDecisionSchema, approvalIdParamSchema } from '../validators/document.validator.js';

export function createApprovalRouter(db, agentClient) {
  const router = Router();
  const controller = createApprovalController(db, agentClient);

  router.use(authenticateJWT);

  router.get('/', controller.list);
  router.post(
    '/:approvalId/approve',
    validate(approvalIdParamSchema, 'params'),
    validate(approvalDecisionSchema),
    controller.approve
  );
  router.post(
    '/:approvalId/reject',
    validate(approvalIdParamSchema, 'params'),
    validate(approvalDecisionSchema),
    controller.reject
  );

  return router;
}

import { Router } from 'express';
import { createAgentController } from '../controllers/agent.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createSessionSchema,
  executeSessionSchema,
  sessionIdParamSchema,
  updatePlanSchema,
} from '../validators/agent.validator.js';

export function createAgentRouter(db, agentClient) {
  const router = Router();
  const controller = createAgentController(db, agentClient);

  router.use(authenticateJWT);

  router.post('/sessions', validate(createSessionSchema), controller.createSession);
  router.get('/sessions', controller.listSessions);
  router.get('/sessions/:sessionId', validate(sessionIdParamSchema, 'params'), controller.getSession);
  router.post(
    '/sessions/:sessionId/execute',
    validate(sessionIdParamSchema, 'params'),
    validate(executeSessionSchema),
    controller.executeSession
  );
  router.put(
    '/sessions/:sessionId/plan',
    validate(sessionIdParamSchema, 'params'),
    validate(updatePlanSchema),
    controller.updatePlan
  );
  router.get(
    '/sessions/:sessionId/events',
    validate(sessionIdParamSchema, 'params'),
    controller.getEvents
  );
  router.get(
    '/sessions/:sessionId/stream',
    validate(sessionIdParamSchema, 'params'),
    controller.streamEvents
  );

  return router;
}

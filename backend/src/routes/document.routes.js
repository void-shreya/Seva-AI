import { Router } from 'express';
import multer from 'multer';
import env from '../config/env.js';
import { createDocumentController } from '../controllers/document.controller.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { documentIdParamSchema, uploadDocumentBodySchema } from '../validators/document.validator.js';

export function createDocumentRouter(db, agentClient) {
  const router = Router();
  const controller = createDocumentController(db, agentClient);

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: env.maxFileSizeMb * 1024 * 1024,
      files: 1,
    },
  });

  router.use(authenticateJWT);

  router.post(
    '/upload',
    upload.single('document'),
    validate(uploadDocumentBodySchema),
    controller.upload
  );
  router.get('/', controller.list);
  router.get('/:documentId', validate(documentIdParamSchema, 'params'), controller.getById);
  router.delete('/:documentId', validate(documentIdParamSchema, 'params'), controller.remove);

  return router;
}

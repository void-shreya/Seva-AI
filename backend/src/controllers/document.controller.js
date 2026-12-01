import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { createDocumentService } from '../services/document.service.js';

export function createDocumentController(db, agentClient) {
  const docService = createDocumentService(db, agentClient);

  return {
    async upload(req, res, next) {
      try {
        const category = req.body?.category || 'other';
        const document = await docService.uploadAndAnalyze(req.user.id, req.file, category);
        return sendSuccess(res, {
          statusCode: 201,
          message: 'Document uploaded and analyzed securely.',
          data: { document },
        });
      } catch (err) {
        return next(err);
      }
    },

    async list(req, res, next) {
      try {
        const documents = await db.listDocuments(req.user.id);
        return sendSuccess(res, {
          message: 'Documents retrieved.',
          data: { documents },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const document = await db.getDocumentById(req.user.id, req.params.documentId);
        if (!document) {
          throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Document retrieved.',
          data: { document },
        });
      } catch (err) {
        return next(err);
      }
    },

    async remove(req, res, next) {
      try {
        const deleted = await db.deleteDocument(req.user.id, req.params.documentId);
        if (!deleted) {
          throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Document deleted successfully.',
          data: { deletedId: deleted.id },
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

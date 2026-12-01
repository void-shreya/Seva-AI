import { randomUUID } from 'crypto';
import env from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';
import { agentServiceClient } from './agent.service.js';

export function isValidPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function createDocumentService(db, agentClient = agentServiceClient) {
  return {
    async uploadAndAnalyze(userId, file, category = 'other') {
      if (!file) {
        throw new AppError('No PDF file provided.', 400, 'FILE_REQUIRED');
      }

      const maxBytes = env.maxFileSizeMb * 1024 * 1024;
      if (file.size > maxBytes) {
        throw new AppError(
          `File size exceeds the ${env.maxFileSizeMb} MB limit.`,
          413,
          'FILE_TOO_LARGE'
        );
      }

      if (file.mimetype !== 'application/pdf' || !isValidPdfBuffer(file.buffer)) {
        throw new AppError(
          'Unsupported file format. Only valid PDF files are accepted.',
          400,
          'UNSUPPORTED_FILE_TYPE'
        );
      }

      const safeExt = 'pdf';
      const storagePath = `${userId}/${randomUUID()}.${safeExt}`;

      await db.uploadDocumentFile(storagePath, file.buffer, 'application/pdf');

      const parseResult = await agentClient.parsePdfWithAgentTool(
        file.buffer,
        file.originalname
      );
      const analysis = parseResult?.analysis || {};
      const readable = Boolean(analysis.readable);
      const hasExtractableText = Boolean(analysis.has_extractable_text);
      const processingStatus = !readable
        ? 'failed'
        : hasExtractableText
        ? 'analyzed'
        : 'unsupported';

      const docRecord = await db.createDocumentRecord(userId, {
        file_name: file.originalname,
        storage_path: storagePath,
        mime_type: 'application/pdf',
        file_size_bytes: file.size,
        document_category: category,
        processing_status: processingStatus,
        extracted_metadata: {
          ...analysis,
          checked: true,
        },
        readiness_notes: !readable
          ? analysis.error || 'Could not read this PDF.'
          : hasExtractableText
          ? `Text extracted from ${analysis.page_count || 1} page(s). The document category can be used in a preliminary checklist.`
          : 'This PDF has no extractable text. It may be scanned or image-based and cannot be checked automatically without OCR.',
        error_message: !readable
          ? analysis.error || 'PDF parsing failed'
          : hasExtractableText
          ? null
          : 'No extractable text; OCR is required for automated content checks.',
      });

      return docRecord;
    },
  };
}

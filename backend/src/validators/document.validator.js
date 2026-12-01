import { z } from 'zod';

export const DOCUMENT_CATEGORIES = [
  'identity_proof',
  'income_certificate',
  'domicile_certificate',
  'caste_certificate',
  'academic_marksheet',
  'bonafide_certificate',
  'bank_passbook',
  'land_record',
  'disability_certificate',
  'bpl_card',
  'other',
];

export const uploadDocumentBodySchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES).optional().default('other'),
});

export const documentIdParamSchema = z.object({
  documentId: z.string().uuid('Invalid document ID format'),
});

export const approvalIdParamSchema = z.object({
  approvalId: z.string().uuid('Invalid approval ID format'),
});

export const approvalDecisionSchema = z.object({
  decisionNote: z.string().trim().max(500).optional(),
});

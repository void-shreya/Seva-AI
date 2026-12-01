import { sendError } from '../utils/apiResponse.js';

/**
 * Validates req[source] ('body' | 'params' | 'query') using a Zod schema
 * and stores parsed output back onto req[source].
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return sendError(res, {
        statusCode: 400,
        message: 'Invalid request data',
        code: 'VALIDATION_ERROR',
        details: result.error.errors.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    req[source] = result.data;
    return next();
  };
}

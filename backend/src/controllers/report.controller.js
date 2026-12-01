import { AppError, sendSuccess } from '../utils/apiResponse.js';

export function createReportController(db) {
  return {
    async list(req, res, next) {
      try {
        const reports = await db.listReports(req.user.id);
        return sendSuccess(res, {
          message: 'Reports retrieved.',
          data: { reports },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const report = await db.getReportById(req.user.id, req.params.reportId);
        if (!report) {
          throw new AppError('Report not found.', 404, 'REPORT_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Report retrieved.',
          data: { report },
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

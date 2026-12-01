import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { agentServiceClient, emitSessionStreamEvent } from '../services/agent.service.js';

export function createApprovalController(db, agentClient = agentServiceClient) {
  async function handleDecision(req, res, next, decision) {
    try {
      const { approvalId } = req.params;
      const decisionNote = req.body?.decisionNote || null;

      const existingList = await db.listApprovals(req.user.id);
      const target = existingList.find((a) => a.id === approvalId);
      if (!target) {
        throw new AppError('Approval checkpoint not found.', 404, 'APPROVAL_NOT_FOUND');
      }
      if (target.status !== 'pending') {
        throw new AppError(
          `Approval checkpoint was already ${target.status}.`,
          409,
          'APPROVAL_ALREADY_DECIDED'
        );
      }

      const updatedApproval = await db.decideApproval(
        req.user.id,
        approvalId,
        decision,
        decisionNote
      );

      // Resume coordinator session with the explicit user approval decision
      const sessionBundle = await db.getAgentSession(req.user.id, target.session_id);
      let updatedSession = sessionBundle?.session || null;

      if (updatedSession) {
        const userDocs = await db.listDocuments(req.user.id);
        const adkRes = await agentClient.invokeExecute({
          session_id: updatedSession.id,
          user_id: req.user.id,
          goal: updatedSession.goal,
          language: updatedSession.language || 'en',
          mode: 'resume_approval',
          approval_decision: decision,
          profile: updatedSession.profile_snapshot || {},
          uploaded_documents: userDocs,
        });

        const events = await db.createExecutionEvents(
          req.user.id,
          updatedSession.id,
          adkRes.trace_events || []
        );
        for (const ev of events) {
          emitSessionStreamEvent(updatedSession.id, { type: 'trace_event', event: ev });
        }

        const history = Array.isArray(updatedSession.conversation_history)
          ? [...updatedSession.conversation_history]
          : [];
        history.push({
          role: 'assistant',
          agentName: 'Coordinator Agent',
          content: adkRes.assistant_message,
          timestamp: new Date().toISOString(),
        });

        updatedSession = await db.updateAgentSession(req.user.id, updatedSession.id, {
          status: adkRes.status,
          current_agent: adkRes.current_agent,
          current_step: adkRes.current_step,
          conversation_history: history,
          discovered_schemes: adkRes.discovered_schemes || updatedSession.discovered_schemes || [],
          eligibility_results: adkRes.eligibility_results || updatedSession.eligibility_results || [],
          final_response: adkRes.assistant_message,
          completed_at: adkRes.status === 'completed' ? new Date().toISOString() : null,
        });

        emitSessionStreamEvent(updatedSession.id, {
          type: 'session_update',
          session: updatedSession,
        });
      }

      return sendSuccess(res, {
        message: `Action ${decision} successfully.`,
        data: { approval: updatedApproval, session: updatedSession },
      });
    } catch (err) {
      return next(err);
    }
  }

  return {
    async list(req, res, next) {
      try {
        const approvals = await db.listApprovals(req.user.id);
        return sendSuccess(res, {
          message: 'Approvals retrieved.',
          data: { approvals },
        });
      } catch (err) {
        return next(err);
      }
    },

    approve(req, res, next) {
      return handleDecision(req, res, next, 'approved');
    },

    reject(req, res, next) {
      return handleDecision(req, res, next, 'rejected');
    },
  };
}

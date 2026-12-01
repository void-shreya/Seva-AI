import { AppError, sendSuccess } from '../utils/apiResponse.js';
import {
  agentServiceClient,
  emitSessionStreamEvent,
  sessionStreamBus,
} from '../services/agent.service.js';
import { createReportService } from '../services/report.service.js';

function mapDbProfileToAgentProfile(profile) {
  if (!profile) return {};
  return {
    state: profile.state || null,
    district: profile.district || null,
    age: profile.age ?? null,
    gender: profile.gender || null,
    education_level: profile.education_level || null,
    employment_category: profile.employment_category || null,
    annual_family_income:
      profile.annual_family_income !== null && profile.annual_family_income !== undefined
        ? Number(profile.annual_family_income)
        : null,
    social_category: profile.social_category || null,
    is_student: profile.is_student ?? null,
    is_farmer: profile.is_farmer ?? null,
    is_bpl: profile.is_bpl ?? null,
    has_disability: profile.has_disability ?? null,
    family_size: profile.family_size ?? null,
    additional_attributes: profile.additional_attributes || {},
  };
}

export function createAgentController(db, agentClient = agentServiceClient) {
  const reportService = createReportService(db);

  return {
    async createSession(req, res, next) {
      try {
        const { goal, language } = req.body;
        const userProfileRes = await db.getUserProfile(req.user.id);
        const profileSnapshot = mapDbProfileToAgentProfile(userProfileRes?.profile);

        const session = await db.createAgentSession(req.user.id, {
          title: goal.length > 72 ? `${goal.slice(0, 69)}...` : goal,
          goal,
          language,
          profileSnapshot,
        });

        return sendSuccess(res, {
          statusCode: 201,
          message: 'Agent session created.',
          data: { session },
        });
      } catch (err) {
        return next(err);
      }
    },

    async executeSession(req, res, next) {
      try {
        const { sessionId } = req.params;
        const { mode, userReply, approvePlan, planSteps } = req.body;

        const existing = await db.getAgentSession(req.user.id, sessionId);
        if (!existing) {
          throw new AppError('Agent session not found.', 404, 'SESSION_NOT_FOUND');
        }

        const { session, plan } = existing;
        const userDocs = await db.listDocuments(req.user.id);

        const history = Array.isArray(session.conversation_history)
          ? [...session.conversation_history]
          : [];

        if (userReply) {
          history.push({
            role: 'user',
            content: userReply,
            timestamp: new Date().toISOString(),
          });
        }

        const runningSession = await db.updateAgentSession(req.user.id, sessionId, {
          status: 'running',
          current_agent: 'Coordinator Agent',
          current_step: 'Invoking Google ADK orchestrator',
          started_at: session.started_at || new Date().toISOString(),
          conversation_history: history,
          error_message: null,
        });

        emitSessionStreamEvent(sessionId, {
          type: 'session_update',
          session: runningSession,
        });

        let adkResult;
        try {
          adkResult = await agentClient.invokeExecute({
            session_id: sessionId,
            user_id: req.user.id,
            goal: session.goal,
            language: session.language || 'en',
            mode: userReply ? 'continue_clarification' : approvePlan ? 'execute_plan' : mode,
            user_reply: userReply || null,
            approve_plan: Boolean(approvePlan),
            plan_steps: planSteps || plan?.steps || null,
            profile: session.profile_snapshot || {},
            uploaded_documents: userDocs,
            conversation_history: history,
          });
        } catch (agentErr) {
          const failedSession = await db.updateAgentSession(req.user.id, sessionId, {
            status: 'failed',
            current_agent: 'Coordinator Agent',
            current_step: 'Agent execution failed',
            error_message: agentErr.message,
          });
          const failedTrace = await db.createExecutionEvents(req.user.id, sessionId, [
            {
              step_index: 99,
              event_type: 'execution_failed',
              agent_name: 'Coordinator Agent',
              step_name: 'ADK Service Invocation',
              status: 'failed',
              error_details: agentErr.message,
              observation: 'Execution halted cleanly due to agent service error.',
            },
          ]);
          for (const ev of failedTrace) {
            emitSessionStreamEvent(sessionId, { type: 'trace_event', event: ev });
          }
          emitSessionStreamEvent(sessionId, {
            type: 'session_update',
            session: failedSession,
          });
          throw agentErr;
        }

        // Persist execution plan
        let savedPlan = plan;
        if (adkResult.plan) {
          savedPlan = await db.upsertAgentPlan(req.user.id, sessionId, {
            summary: adkResult.plan.summary,
            steps: adkResult.plan.steps,
            isApproved: Boolean(approvePlan || adkResult.status === 'completed'),
            editedByUser: Boolean(planSteps),
          });
        }

        // Persist execution trace events & stream to SSE subscribers
        const persistedEvents = await db.createExecutionEvents(
          req.user.id,
          sessionId,
          adkResult.trace_events || []
        );
        for (const ev of persistedEvents) {
          emitSessionStreamEvent(sessionId, {
            type: 'trace_event',
            event: {
              ...ev,
              tool_name: ev.metadata?.tool_name || null,
            },
          });
        }

        // Persist approval checkpoint if coordinator paused for human approval
        let createdApproval = null;
        if (adkResult.status === 'awaiting_approval' && adkResult.approval?.needed) {
          createdApproval = await db.createApproval(req.user.id, sessionId, {
            action_type: adkResult.approval.action_type || 'external_action',
            proposed_action: adkResult.approval.proposed_action,
            reason: adkResult.approval.reason,
            data_involved: adkResult.approval.data_involved || {},
            consequences: adkResult.approval.consequences,
            status: 'pending',
          });
        }

        // Persist generated report if workflow completed with report payload
        let savedReport = null;
        if (adkResult.report) {
          savedReport = await reportService.saveFromAgentReport(
            req.user.id,
            sessionId,
            adkResult.report
          );
        }

        history.push({
          role: 'assistant',
          agentName: adkResult.current_agent || 'Coordinator Agent',
          content: adkResult.assistant_message,
          timestamp: new Date().toISOString(),
        });

        const updatedSession = await db.updateAgentSession(req.user.id, sessionId, {
          status: adkResult.status,
          current_agent: adkResult.current_agent,
          current_step: adkResult.current_step,
          clarification_question: adkResult.clarification?.needed
            ? adkResult.clarification.question
            : null,
          clarification_fields: adkResult.clarification?.missing_fields || [],
          conversation_history: history,
          profile_snapshot: adkResult.updated_profile || session.profile_snapshot,
          discovered_schemes: adkResult.discovered_schemes || session.discovered_schemes || [],
          eligibility_results: adkResult.eligibility_results || session.eligibility_results || [],
          document_results: adkResult.document_results || session.document_results || {},
          final_response: adkResult.assistant_message,
          retry_count: (session.retry_count || 0) + (adkResult.retry_count || 0),
          error_message: adkResult.error_message || null,
          completed_at: adkResult.status === 'completed' ? new Date().toISOString() : null,
        });

        emitSessionStreamEvent(sessionId, {
          type: 'session_update',
          session: updatedSession,
        });

        return sendSuccess(res, {
          message: 'Agent execution step processed.',
          data: {
            session: updatedSession,
            plan: savedPlan,
            events: persistedEvents,
            approval: createdApproval,
            report: savedReport,
          },
        });
      } catch (err) {
        return next(err);
      }
    },

    async updatePlan(req, res, next) {
      try {
        const { sessionId } = req.params;
        const existing = await db.getAgentSession(req.user.id, sessionId);
        if (!existing) {
          throw new AppError('Agent session not found.', 404, 'SESSION_NOT_FOUND');
        }
        const savedPlan = await db.upsertAgentPlan(req.user.id, sessionId, {
          summary: existing.plan?.summary || 'User-edited execution plan',
          steps: req.body.steps,
          isApproved: existing.plan?.is_approved || false,
          editedByUser: true,
        });
        return sendSuccess(res, {
          message: 'Execution plan updated.',
          data: { plan: savedPlan },
        });
      } catch (err) {
        return next(err);
      }
    },

    async listSessions(req, res, next) {
      try {
        const sessions = await db.listAgentSessions(req.user.id);
        return sendSuccess(res, {
          message: 'Agent sessions retrieved.',
          data: { sessions },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getSession(req, res, next) {
      try {
        const result = await db.getAgentSession(req.user.id, req.params.sessionId);
        if (!result) {
          throw new AppError('Agent session not found.', 404, 'SESSION_NOT_FOUND');
        }
        return sendSuccess(res, {
          message: 'Agent session retrieved.',
          data: result,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getEvents(req, res, next) {
      try {
        const existing = await db.getAgentSession(req.user.id, req.params.sessionId);
        if (!existing) {
          throw new AppError('Agent session not found.', 404, 'SESSION_NOT_FOUND');
        }
        const events = await db.getSessionEvents(req.user.id, req.params.sessionId);
        return sendSuccess(res, {
          message: 'Execution trace events retrieved.',
          data: { events },
        });
      } catch (err) {
        return next(err);
      }
    },

    async streamEvents(req, res, next) {
      try {
        const { sessionId } = req.params;
        const existing = await db.getAgentSession(req.user.id, sessionId);
        if (!existing) {
          throw new AppError('Agent session not found.', 404, 'SESSION_NOT_FOUND');
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();

        const sendEvent = (payload) => {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        };

        const priorEvents = await db.getSessionEvents(req.user.id, sessionId);
        for (const ev of priorEvents) {
          sendEvent({ type: 'trace_event', event: ev });
        }

        const listener = (payload) => sendEvent(payload);
        sessionStreamBus.on(`session:${sessionId}`, listener);

        const heartbeat = setInterval(() => {
          res.write(': heartbeat\n\n');
        }, 15000);

        req.on('close', () => {
          clearInterval(heartbeat);
          sessionStreamBus.off(`session:${sessionId}`, listener);
          res.end();
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

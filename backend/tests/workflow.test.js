import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { AppError } from '../src/utils/apiResponse.js';
import { createInMemoryDb } from './helpers/mockDb.js';

describe('SEVA AI End-to-End Agent, Document, Report & Approval APIs', () => {
  let db;
  let app;
  let tokenA;
  let tokenB;

  const mockAgentClient = {
    async invokeExecute(payload) {
      if (payload.goal.includes('submit application')) {
        if (payload.approval_decision === 'approved') {
          return {
            status: 'completed',
            current_agent: 'Coordinator Agent',
            current_step: 'Prepared portal packet',
            assistant_message: 'Packet prepared for manual review on official portal.',
            trace_events: [
              {
                step_index: 1,
                event_type: 'approval_executed',
                agent_name: 'Coordinator Agent',
                step_name: 'Prepare portal handoff',
                status: 'completed',
                observation: 'User approved action.',
              },
            ],
          };
        }
        return {
          status: 'awaiting_approval',
          current_agent: 'Coordinator Agent',
          current_step: 'Awaiting user approval',
          approval: {
            needed: true,
            action_type: 'external_portal_handoff',
            proposed_action: 'Prepare packet for external portal',
            reason: 'User asked to submit externally.',
            data_involved: { profile: payload.profile },
            consequences: 'Generates export summary.',
          },
          assistant_message: 'Please approve or reject before proceeding.',
          trace_events: [
            {
              step_index: 0,
              event_type: 'awaiting_approval',
              agent_name: 'Coordinator Agent',
              step_name: 'Approval checkpoint',
              status: 'awaiting_approval',
              observation: 'Paused for approval.',
            },
          ],
        };
      }

      return {
        status: 'completed',
        current_agent: 'Report Generation Agent',
        current_step: 'Completed report',
        plan: {
          summary: 'Plan for MP scholarship discovery',
          steps: [
            { id: 'step-research', title: 'Search schemes', agent: 'Scheme Research Agent', description: '', status: 'completed', enabled: true },
          ],
        },
        updated_profile: { state: 'Madhya Pradesh', is_student: true },
        discovered_schemes: [
          { slug: 'mp-post-matric-scholarship-obc', name: 'MP OBC Scholarship', official_url: 'https://scholarshipportal.mp.gov.in/' },
        ],
        eligibility_results: [
          {
            schemeSlug: 'mp-post-matric-scholarship-obc',
            schemeName: 'MP OBC Scholarship',
            status: 'Potentially eligible',
            satisfied: ['MP Resident'],
            unsatisfied: [],
            unknown: [],
            explanation: 'Preliminary criteria matched.',
          },
        ],
        document_results: { checklist: [], missing_categories: [] },
        report: {
          title: 'Application Readiness Report: MP Scholarship',
          summary: 'Preliminary eligibility check complete.',
          discovered_schemes: [],
          eligibility_assessments: [],
          document_checklist: [],
          missing_information: [],
          official_links: [{ label: 'MP Portal', url: 'https://scholarshipportal.mp.gov.in/' }],
          source_citations: [],
          next_steps: ['Apply on MP Scholarship Portal 2.0'],
        },
        assistant_message: 'Found 1 potentially eligible scholarship.',
        trace_events: [
          {
            step_index: 1,
            event_type: 'tool_completed',
            agent_name: 'Scheme Research Agent',
            step_name: 'Search government scholarships',
            tool_name: 'search_government_schemes',
            status: 'completed',
            observation: 'Retrieved MP OBC Scholarship',
            duration_ms: 42,
          },
        ],
        retry_count: 0,
      };
    },

    async parsePdfWithAgentTool(buffer, fileName) {
      return {
        file_name: fileName,
        analysis: { readable: true, page_count: 1, text_length: buffer.length },
      };
    },

    async invokeChat(payload) {
      return {
        reply: `Grounded reply for: ${payload.message}`,
        detected_language: payload.language === 'auto' ? 'hinglish' : payload.language,
        citations: [{ label: 'MP Scholarship Portal 2.0', url: 'https://scholarshipportal.mp.gov.in/' }],
        grounded: true,
        disclaimer: 'Verified portal data only.',
      };
    },
  };

  beforeEach(async () => {
    db = createInMemoryDb();
    app = createApp({ db, agentClient: mockAgentClient });

    const regA = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen A',
      email: 'citizena@example.com',
      password: 'Password123',
    });
    tokenA = regA.body.data.token;

    const regB = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen B',
      email: 'citizenb@example.com',
      password: 'Password123',
    });
    tokenB = regB.body.data.token;
  });

  it('creates an agent session, executes ADK workflow, persists traces & report, and enforces ownership', async () => {
    const createRes = await request(app)
      .post('/api/agent/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ goal: 'Find government scholarships in Madhya Pradesh', language: 'en' });
    expect(createRes.status).toBe(201);
    const sessionId = createRes.body.data.session.id;

    const execRes = await request(app)
      .post(`/api/agent/sessions/${sessionId}/execute`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ mode: 'plan_or_run' });
    expect(execRes.status).toBe(200);
    expect(execRes.body.data.session.status).toBe('completed');
    expect(execRes.body.data.report.title).toContain('Application Readiness Report');
    expect(execRes.body.data.events.length).toBe(1);

    // Citizen B cannot access Citizen A's session or report
    const crossSession = await request(app)
      .get(`/api/agent/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossSession.status).toBe(404);

    const reportsResA = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(reportsResA.body.data.reports.length).toBe(1);

    const reportId = reportsResA.body.data.reports[0].id;
    const crossReport = await request(app)
      .get(`/api/reports/${reportId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossReport.status).toBe(404);
  });

  it('validates PDF uploads, rejects invalid files, and isolates document ownership', async () => {
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF');
    const okRes = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('category', 'income_certificate')
      .attach('document', validPdf, { filename: 'income.pdf', contentType: 'application/pdf' });

    expect(okRes.status).toBe(201);
    expect(okRes.body.data.document.processing_status).toBe('analyzed');

    const badRes = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('category', 'income_certificate')
      .attach('document', Buffer.from('not a pdf'), { filename: 'fake.pdf', contentType: 'application/pdf' });
    expect(badRes.status).toBe(400);
    expect(badRes.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');

    const docId = okRes.body.data.document.id;
    const crossDoc = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossDoc.status).toBe(404);
  });

  it('enforces approval checkpoints and prevents unauthorized or duplicate approvals', async () => {
    const sessRes = await request(app)
      .post('/api/agent/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ goal: 'Please submit application for me', language: 'en' });
    const sessionId = sessRes.body.data.session.id;

    const execRes = await request(app)
      .post(`/api/agent/sessions/${sessionId}/execute`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(execRes.body.data.session.status).toBe('awaiting_approval');
    const approvalId = execRes.body.data.approval.id;

    // Citizen B cannot approve Citizen A's checkpoint
    const crossApprove = await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({});
    expect(crossApprove.status).toBe(404);

    // Citizen A approves
    const approveRes = await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.approval.status).toBe('approved');
    expect(approveRes.body.data.session.status).toBe('completed');

    // Re-approving same checkpoint fails with 409
    const dupApprove = await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(dupApprove.status).toBe(409);
  });

  it('records failed trace event cleanly when agent service is unreachable', async () => {
    const failingApp = createApp({
      db,
      agentClient: {
        async invokeExecute() {
          throw new AppError('Agent service unreachable', 503, 'AGENT_SERVICE_UNAVAILABLE');
        },
      },
    });

    const sessRes = await request(failingApp)
      .post('/api/agent/sessions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ goal: 'Find farmer support schemes' });
    const sessionId = sessRes.body.data.session.id;

    const failExec = await request(failingApp)
      .post(`/api/agent/sessions/${sessionId}/execute`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(failExec.status).toBe(503);

    const eventsRes = await request(failingApp)
      .get(`/api/agent/sessions/${sessionId}/events`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(eventsRes.body.data.events[0].status).toBe('failed');
  });

  it('routes multilingual chatbot requests via Express /api/chat safely', async () => {
    const res = await request(app).post('/api/chat').send({
      message: 'Mujhe MP mein scholarship chahiye',
      language: 'auto',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.grounded).toBe(true);
    expect(res.body.data.detected_language).toBe('hinglish');
  });
});

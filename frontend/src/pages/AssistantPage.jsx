import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot, Plus, Activity, FileCheck2 } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import GoalInput from '../components/GoalInput';
import ChatInterface from '../components/ChatInterface';
import AgentPlan from '../components/AgentPlan';
import AgentStatus from '../components/AgentStatus';
import AgentTimeline from '../components/AgentTimeline';
import ApprovalDialog from '../components/ApprovalDialog';
import EligibilityCard from '../components/EligibilityCard';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import HowToUseButton from '../components/HowToUseButton';
import { API_BASE_URL, agentApi, approvalApi } from '../services/api';

export default function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSessionId = searchParams.get('sessionId');
  const autoStart = searchParams.get('autoStart') === '1';

  const [sessions, setSessions] = useState([]);
  const [session, setSession] = useState(null);
  const [plan, setPlan] = useState(null);
  const [events, setEvents] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const loadSessions = useCallback(async () => {
    try {
      const res = await agentApi.listSessions();
      setSessions(res.data?.sessions || []);
    } catch {
      // Handled when selecting active session
    }
  }, []);

  const loadSessionDetail = useCallback(async (id) => {
    if (!id) {
      setSession(null);
      setPlan(null);
      setEvents([]);
      setApprovals([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [sessRes, evtRes, appRes] = await Promise.all([
        agentApi.getSession(id),
        agentApi.getEvents(id),
        approvalApi.list(),
      ]);
      setSession(sessRes.data?.session || null);
      setPlan(sessRes.data?.plan || null);
      setEvents(evtRes.data?.events || []);
      const sessionApprovals = (appRes.data?.approvals || []).filter(
        (a) => a.session_id === id
      );
      setApprovals(sessionApprovals);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load agent session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    loadSessionDetail(activeSessionId);
  }, [activeSessionId, loadSessionDetail]);

  const startEventStream = useCallback((id) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const token = localStorage.getItem('seva_token');
    fetch(`${API_BASE_URL}/agent/sessions/${id}/stream`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok || !response.body) return;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';
          for (const chunk of parts) {
            const dataLine = chunk
              .split('\n')
              .find((l) => l.startsWith('data: '));
            if (!dataLine) continue;
            try {
              const payload = JSON.parse(dataLine.slice(6));
              if (payload.type === 'trace_event' && payload.event) {
                setEvents((prev) => {
                  if (prev.some((e) => e.id && e.id === payload.event.id)) return prev;
                  return [...prev, payload.event];
                });
              } else if (payload.type === 'session_update' && payload.session) {
                setSession(payload.session);
              }
            } catch {
              // Ignore malformed SSE keepalive chunks
            }
          }
        }
      })
      .catch(() => {
        // Stream closed or aborted
      });
  }, []);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (autoStart && activeSessionId && session && session.status === 'pending' && !executing) {
      setSearchParams({ sessionId: activeSessionId }, { replace: true });
      setExecuting(true);
      startEventStream(activeSessionId);
      agentApi
        .executeSession(activeSessionId, { mode: 'plan_or_run' })
        .then(() => loadSessionDetail(activeSessionId))
        .catch((err) => {
          setError(err.response?.data?.message || 'Failed to execute agent workflow.');
        })
        .finally(() => {
          setExecuting(false);
        });
    }
  }, [autoStart, activeSessionId, session, executing, setSearchParams, startEventStream, loadSessionDetail]);

  const handleStartGoal = async ({ goal, language }) => {
    setExecuting(true);
    setError('');
    try {
      const created = await agentApi.createSession({ goal, language });
      const newSession = created.data.session;
      setSearchParams({ sessionId: newSession.id });
      await loadSessions();

      startEventStream(newSession.id);
      await agentApi.executeSession(newSession.id, { mode: 'plan_or_run' });
      await loadSessionDetail(newSession.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to execute agent workflow.');
    } finally {
      setExecuting(false);
    }
  };

  const handleFollowUp = async (message) => {
    if (!activeSessionId) return;
    setExecuting(true);
    setError('');
    try {
      startEventStream(activeSessionId);
      await agentApi.executeSession(activeSessionId, { userReply: message });
      await loadSessionDetail(activeSessionId);
      await loadSessions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reply to agent coordinator.');
    } finally {
      setExecuting(false);
    }
  };

  const handleExecutePlan = async (steps) => {
    if (!activeSessionId) return;
    setExecuting(true);
    setError('');
    try {
      startEventStream(activeSessionId);
      await agentApi.executeSession(activeSessionId, { approvePlan: true, planSteps: steps });
      await loadSessionDetail(activeSessionId);
      await loadSessions();
    } catch (err) {
      setError(err.response?.data?.message || 'Plan execution failed.');
    } finally {
      setExecuting(false);
    }
  };

  const handleSavePlanSteps = async (steps) => {
    if (!activeSessionId) return;
    const res = await agentApi.updatePlan(activeSessionId, { steps });
    setPlan(res.data?.plan || plan);
  };

  const handleApprovalDecision = async (approvalId, decision) => {
    setExecuting(true);
    setError('');
    try {
      if (decision === 'approve') {
        await approvalApi.approve(approvalId);
      } else {
        await approvalApi.reject(approvalId);
      }
      await loadSessionDetail(activeSessionId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record approval decision.');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">AI Benefits Assistant</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Collaborate with specialized benefit-discovery agents in English, Hinglish, or Hindi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <HowToUseButton
              featureTitle="AI Benefits Assistant"
              purpose="Guides you from a natural-language goal through an editable plan, clarification questions, official portal checks, and a personalized readiness report."
              steps={[
                'Type your need (e.g., "Find scholarships in Madhya Pradesh") and click Start Discovery.',
                'If asked for details like income or education level, reply in the conversation box.',
                'Review the generated plan, approve any paused checkpoints, and open your Readiness Report.',
              ]}
            />
            {sessions.length > 0 && (
              <select
                value={activeSessionId || ''}
                onChange={(e) =>
                  e.target.value ? setSearchParams({ sessionId: e.target.value }) : setSearchParams({})
                }
                className="input-field py-2 text-xs max-w-[240px]"
              >
                <option value="">+ New Discovery Session</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title || s.goal}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="btn-secondary py-2 px-3 text-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New Goal</span>
            </button>
          </div>
        </div>

        {error && <ErrorState message={error} />}

        {!activeSessionId ? (
          <div className="card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
                <Bot className="h-5 w-5 text-teal-400" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  What government benefit are you looking for?
                </h2>
                <p className="text-xs text-slate-500">
                  The Coordinator Agent will plan, clarify missing details, search official portals,
                  and check your readiness.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your goal and relevant profile details may be sent to the configured AI service
              (Google Gemini when enabled) to generate this check. Do not include Aadhaar, bank
              account numbers, or other identity numbers.
            </p>
            <GoalInput onSubmit={handleStartGoal} loading={executing} />
          </div>
        ) : loading ? (
          <LoadingState label="Loading agent session..." />
        ) : session ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-5">
              {/* Session Header */}
              <div className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Citizen Goal
                    </span>
                    <h2 className="text-base font-bold text-navy-950 mt-0.5">{session.goal}</h2>
                  </div>
                  <AgentStatus status={executing ? 'running' : session.status} />
                </div>
                {session.current_agent && (
                  <p className="mt-2 text-xs text-slate-500">
                    Active Agent: <span className="font-medium text-slate-700">{session.current_agent}</span>
                    {session.current_step ? ` • ${session.current_step}` : ''}
                  </p>
                )}
              </div>

              {/* Execution Plan */}
              {plan && (
                <AgentPlan
                  plan={plan}
                  disabled={executing}
                  onUpdateSteps={handleSavePlanSteps}
                  onApproveAndRun={handleExecutePlan}
                />
              )}

              {/* Pending Approval Checkpoints */}
              {approvals.map((app) => (
                <ApprovalDialog
                  key={app.id}
                  approval={app}
                  loading={executing}
                  onApprove={(id) => handleApprovalDecision(id, 'approve')}
                  onReject={(id) => handleApprovalDecision(id, 'reject')}
                />
              ))}

              {/* Conversation Thread */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">Agent Conversation</h3>
                  <HowToUseButton
                    featureTitle="Agent Conversation"
                    purpose="Lets you answer follow-up questions or provide extra context so the eligibility check is accurate."
                    steps={[
                      'Read the latest assistant question.',
                      'Type your answer in plain English, Hinglish, or Hindi and click Send.',
                    ]}
                  />
                </div>
                {executing && <LoadingState compact label="Agents are executing tools and verifying sources..." />}
                <ChatInterface
                  messages={session.conversation_history || []}
                  clarificationPrompt={session.clarification_question || ''}
                  sending={executing}
                  onSendFollowUp={handleFollowUp}
                />
              </div>

              {/* Preliminary Eligibility Findings */}
              {Array.isArray(session.eligibility_results) && session.eligibility_results.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Preliminary Eligibility Assessment
                    </h3>
                    <Link
                      to="/reports"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      <span>Open Full Readiness Report</span>
                    </Link>
                  </div>
                  {session.eligibility_results.map((item, idx) => (
                    <EligibilityCard key={idx} assessment={item} />
                  ))}
                </div>
              )}
            </div>

            {/* Execution Trace Side Column */}
            <div className="space-y-4">
              <div className="card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-teal-600" />
                    <h3 className="text-sm font-bold text-slate-900">Execution Trace</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <HowToUseButton
                      featureTitle="Execution Trace"
                      purpose="Shows the agent and tool events recorded for this workflow so you can review how it reached its result."
                      steps={[
                        'Workflow events appear as each response is saved. Click any step card to expand its summary and timestamp.',
                      ]}
                    />
                    <Link
                      to={`/monitor?sessionId=${session.id}`}
                      className="text-xs font-medium text-navy-700 hover:underline"
                    >
                      Full Monitor
                    </Link>
                  </div>
                </div>
                <AgentTimeline events={events} />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

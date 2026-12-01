import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, RefreshCw } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import AgentStatus from '../components/AgentStatus';
import AgentTimeline from '../components/AgentTimeline';
import ApprovalDialog from '../components/ApprovalDialog';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import HowToUseButton from '../components/HowToUseButton';
import { agentApi, approvalApi } from '../services/api';

export default function MonitorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('sessionId') || '');
  const [events, setEvents] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sessRes, appRes] = await Promise.all([agentApi.listSessions(), approvalApi.list()]);
      const list = sessRes.data?.sessions || [];
      setSessions(list);
      setApprovals(appRes.data?.approvals || []);
      const targetId = selectedId || list[0]?.id || '';
      if (targetId) {
        setSelectedId(targetId);
        const evtRes = await agentApi.getEvents(targetId);
        setEvents(evtRes.data?.events || []);
      } else {
        setEvents([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load the execution monitor.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeSession = sessions.find((s) => s.id === selectedId);
  const sessionApprovals = approvals.filter((a) => a.session_id === selectedId);

  const handleDecision = async (approvalId, action) => {
    setError('');
    try {
      if (action === 'approve') await approvalApi.approve(approvalId);
      else await approvalApi.reject(approvalId);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to record the approval decision.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Agent Execution Monitor</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Audit every agent handoff, real tool invocation, retry attempt, and approval gate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <HowToUseButton
              featureTitle="Agent Execution Monitor"
              purpose="Provides a full audit trail of every specialist agent step, tool invocation, retry count, and human approval checkpoint."
              steps={[
                'Select any session from the dropdown to inspect its timeline.',
                'Click the arrow on any tool card to inspect inputs, outputs, and execution duration.',
                'Approve or reject any pending human approval checkpoint directly on this page.',
              ]}
            />
            {sessions.length > 0 && (
              <select
                aria-label="Select an agent session"
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setSearchParams({ sessionId: e.target.value });
                }}
                className="input-field py-2 text-xs max-w-[260px]"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title || s.goal}
                  </option>
                ))}
              </select>
            )}
            <button type="button" onClick={loadData} className="btn-secondary py-2 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading execution trace..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : !activeSession ? (
          <EmptyState
            icon={Activity}
            title="No agent sessions recorded"
            description="Start a discovery session in the AI Assistant to inspect recorded agent execution traces."
          />
        ) : (
          <div className="space-y-5">
            <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Selected Session
                </p>
                <h2 className="text-base font-bold text-navy-950 mt-0.5">{activeSession.goal}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Retries: {activeSession.retry_count || 0} • Created{' '}
                  {new Date(activeSession.created_at).toLocaleString('en-IN')}
                </p>
              </div>
              <AgentStatus status={activeSession.status} />
            </div>

            {sessionApprovals.map((app) => (
              <ApprovalDialog
                key={app.id}
                approval={app}
                onApprove={(id) => handleDecision(id, 'approve')}
                onReject={(id) => handleDecision(id, 'reject')}
              />
            ))}

            <div className="card p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Execution Trace &amp; Tool Invocations ({events.length})
              </h3>
              <AgentTimeline events={events} />
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

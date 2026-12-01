import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Compass, FileText, ClipboardCheck, Activity } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DashboardLayout from '../components/DashboardLayout';
import DashboardStats from '../components/DashboardStats';
import GoalInput from '../components/GoalInput';
import AgentStatus from '../components/AgentStatus';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import HowToUseButton from '../components/HowToUseButton';
import QuickEligibilityFinder from '../components/QuickEligibilityFinder';
import { useAuth } from '../context/AuthContext';
import { agentApi, approvalApi, reportApi } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [reports, setReports] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showQuickFinder, setShowQuickFinder] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      try {
        const [sessRes, repRes, appRes] = await Promise.allSettled([
          agentApi.listSessions(),
          reportApi.list(),
          approvalApi.list(),
        ]);
        if (!active) return;
        setSessions(sessRes.status === 'fulfilled' ? sessRes.value.data?.sessions || [] : []);
        setReports(repRes.status === 'fulfilled' ? repRes.value.data?.reports || [] : []);
        setApprovals(appRes.status === 'fulfilled' ? appRes.value.data?.approvals || [] : []);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickGoal = async ({ goal, language }) => {
    setCreating(true);
    setError('');
    try {
      const res = await agentApi.createSession({ goal, language });
      const sessionId = res.data?.session?.id;
      navigate(`/assistant?sessionId=${sessionId}&autoStart=1`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start agent session. Ensure backend is running.');
    } finally {
      setCreating(false);
    }
  };

  const uniqueSchemesCount = new Set(
    sessions.flatMap((s) => (s.discovered_schemes || []).map((sc) => sc.slug || sc.name))
  ).size;

  const stats = {
    sessionsCount: sessions.length,
    schemesDiscovered: uniqueSchemesCount,
    reportsCount: reports.length,
    pendingApprovals: approvals.filter((a) => a.status === 'pending').length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">
              Namaste, {user?.fullName?.split(' ')[0] || 'Citizen'}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Start a new scheme search, check quick eligibility, or revisit your saved reports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuickFinder((v) => !v)}
              className="btn-secondary"
            >
              <Compass className="h-4 w-4 text-teal-600" />
              <span>{showQuickFinder ? 'Hide Quick Finder' : '3-Step Quick Finder'}</span>
            </button>
            <Link to="/assistant" className="btn-primary">
              <Bot className="h-4 w-4" />
              <span>Open AI Assistant</span>
            </Link>
          </div>
        </div>

        {/* Optional 3-Step Quick Benefit Finder */}
        {showQuickFinder && <QuickEligibilityFinder isAuthenticated />}

        {/* Quick-Start Goal Input */}
        <div className="card p-6 border-navy-200 bg-gradient-to-br from-white via-white to-ivory-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-navy-950">
              Start a New Benefits Discovery Goal
            </h2>
            <HowToUseButton
              featureTitle="Benefits Discovery Goal"
              purpose="Launches SEVA AI's multi-agent pipeline to search schemes, check your eligibility, and build a document readiness report."
              steps={[
                'Type what kind of help you need in English, Hinglish, or Hindi (or click a sample chip).',
                'Click "Start Discovery" to open the AI Assistant and review the step-by-step plan.',
                'Reply to any brief follow-up question to get your full personalized report.',
              ]}
            />
          </div>
          {error && (
            <p className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          <GoalInput onSubmit={handleQuickGoal} loading={creating} />
        </div>

        {/* Real Database Stats */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Activity Overview
            </span>
            <HowToUseButton
              featureTitle="Dashboard Overview Cards"
              purpose="Shows real counts of your saved agent sessions, discovered schemes, readiness reports, and pending approvals."
              steps={[
                'Counts update automatically each time you run an AI Assistant workflow.',
                'If Pending Approvals is greater than 0, open the Agent Monitor or Assistant to approve or reject.',
              ]}
            />
          </div>
          <DashboardStats stats={stats} />
        </div>

        {/* Real Session Outcome Visualization */}
        {sessions.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Session Activity Breakdown
              </h2>
              <HowToUseButton
                featureTitle="Session Activity Breakdown"
                purpose="Visualizes how many of your discovery runs are completed, waiting for input, awaiting approval, or failed."
                steps={['Hover over any bar to view exact session counts by status.']}
              />
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    {
                      name: 'Completed',
                      count: sessions.filter((s) => s.status === 'completed').length,
                    },
                    {
                      name: 'Needs Input',
                      count: sessions.filter((s) => s.status === 'waiting_for_input').length,
                    },
                    {
                      name: 'Approval',
                      count: sessions.filter((s) => s.status === 'awaiting_approval').length,
                    },
                    {
                      name: 'Running/Pending',
                      count: sessions.filter((s) => ['running', 'pending'].includes(s.status)).length,
                    },
                    {
                      name: 'Failed',
                      count: sessions.filter((s) => s.status === 'failed').length,
                    },
                  ]}
                >
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Recent Activity & Saved Reports */}
        {loading ? (
          <LoadingState label="Loading your activity..." />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">Recent Agent Sessions</h2>
                  <HowToUseButton
                    featureTitle="Recent Agent Sessions"
                    purpose="Lets you reopen any past discovery conversation without starting over."
                    steps={[
                      'Click any session card to resume where you left off in the AI Assistant.',
                      'Click "View Monitor" to audit exact tool calls and timestamps.',
                    ]}
                  />
                </div>
                <Link to="/monitor" className="text-xs font-medium text-navy-700 hover:underline">
                  View Monitor
                </Link>
              </div>
              {sessions.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No sessions yet"
                  description="Submit your first natural-language goal above to watch SEVA AI agents plan, search, and evaluate schemes."
                />
              ) : (
                <div className="space-y-3">
                  {sessions.slice(0, 5).map((s) => (
                    <Link
                      key={s.id}
                      to={`/assistant?sessionId=${s.id}`}
                      className="block rounded-xl border border-slate-200 p-3.5 hover:border-navy-300 hover:bg-ivory-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 line-clamp-1">
                          {s.title || s.goal}
                        </p>
                        <AgentStatus status={s.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(s.created_at).toLocaleString('en-IN')}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">Saved Readiness Reports</h2>
                  <HowToUseButton
                    featureTitle="Saved Readiness Reports"
                    purpose="Stores completed scheme reports with eligibility status, missing documents, and official links."
                    steps={[
                      'Click any saved report to review, copy, or print your readiness checklist.',
                    ]}
                  />
                </div>
                <Link to="/reports" className="text-xs font-medium text-navy-700 hover:underline">
                  All Reports
                </Link>
              </div>
              {reports.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="No reports generated yet"
                  description="Complete an assistant session to generate a personalized eligibility and document readiness report."
                />
              ) : (
                <div className="space-y-3">
                  {reports.slice(0, 5).map((r) => (
                    <Link
                      key={r.id}
                      to={`/reports?reportId=${r.id}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-navy-300 hover:bg-ivory-50 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{r.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(r.created_at).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Navigation */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Link to="/documents" className="card-interactive p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Upload Documents</p>
              <p className="text-xs text-slate-500">Analyze PDF readiness privately</p>
            </div>
          </Link>
          <Link to="/monitor" className="card-interactive p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Inspect Agent Trace</p>
              <p className="text-xs text-slate-500">Review recorded tool calls &amp; retries</p>
            </div>
          </Link>
          <Link to="/profile" className="card-interactive p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-100 text-amber-800">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Update Citizen Profile</p>
              <p className="text-xs text-slate-500">Set state, category &amp; income</p>
            </div>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}

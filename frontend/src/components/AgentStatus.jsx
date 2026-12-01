const STATUS_MAP = {
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  running: { label: 'Running', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  completed: { label: 'Completed', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  failed: { label: 'Failed', cls: 'bg-red-50 text-red-700 border-red-200' },
  waiting_for_input: {
    label: 'Clarification Needed',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    cls: 'bg-purple-50 text-purple-800 border-purple-200',
  },
};

export default function AgentStatus({ status }) {
  const cfg = STATUS_MAP[status] || {
    label: status || 'Unknown',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      {status === 'running' && (
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600 animate-pulse" />
      )}
      {cfg.label}
    </span>
  );
}

import { ShieldAlert, Check, X } from 'lucide-react';

export default function ApprovalDialog({ approval, onApprove, onReject, loading = false }) {
  if (!approval) return null;

  return (
    <div className="card border-purple-200 bg-purple-50/50 p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            Human Approval Checkpoint
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">{approval.proposed_action}</h3>
          <p className="text-sm text-slate-600 mt-1">{approval.reason}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="font-semibold text-slate-700 mb-1">Data Involved</p>
          <pre className="whitespace-pre-wrap text-slate-600 font-sans">
            {typeof approval.data_involved === 'string'
              ? approval.data_involved
              : JSON.stringify(approval.data_involved, null, 2)}
          </pre>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
          <p className="font-semibold text-amber-900 mb-1">Potential Consequences</p>
          <p className="text-amber-800 leading-relaxed">{approval.consequences}</p>
        </div>
      </div>

      {approval.status === 'pending' ? (
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => onReject(approval.id)}
            className="btn-secondary border-red-200 text-red-700 hover:bg-red-50"
          >
            <X className="h-4 w-4" />
            <span>Reject Action</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onApprove(approval.id)}
            className="btn-teal"
          >
            <Check className="h-4 w-4" />
            <span>Approve &amp; Continue</span>
          </button>
        </div>
      ) : (
        <div className="text-xs font-semibold text-slate-600">
          Decision recorded: <span className="uppercase">{approval.status}</span>
        </div>
      )}
    </div>
  );
}

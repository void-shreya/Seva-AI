import { useState } from 'react';
import { CheckCircle2, Edit3, Play, ListChecks } from 'lucide-react';

export default function AgentPlan({ plan, onApproveAndRun, onUpdateSteps, disabled = false }) {
  const [editing, setEditing] = useState(false);
  const [steps, setSteps] = useState(plan?.steps || []);

  if (!plan) return null;

  const handleToggleStep = (index) => {
    const next = steps.map((s, idx) =>
      idx === index ? { ...s, enabled: s.enabled === false ? true : false } : s
    );
    setSteps(next);
  };

  const handleSaveEdits = async () => {
    if (onUpdateSteps) {
      await onUpdateSteps(steps);
    }
    setEditing(false);
  };

  return (
    <div className="card p-5 border-navy-200 bg-navy-50/30">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-navy-800" />
          <h3 className="text-sm font-bold text-navy-950">Coordinator Execution Plan</h3>
        </div>
        <div className="flex items-center gap-2">
          {!plan.is_approved && onUpdateSteps && (
            <button
              type="button"
              onClick={() => (editing ? handleSaveEdits() : setEditing(true))}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{editing ? 'Save Plan' : 'Edit Steps'}</span>
            </button>
          )}
          {!plan.is_approved && onApproveAndRun && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApproveAndRun(steps)}
              className="btn-teal py-1.5 px-3 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Execute Plan</span>
            </button>
          )}
        </div>
      </div>

      {plan.summary && <p className="text-xs text-slate-600 mb-3">{plan.summary}</p>}

      <ol className="space-y-2">
        {steps.map((step, idx) => {
          const isEnabled = step.enabled !== false;
          return (
            <li
              key={step.id || idx}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-xs ${
                isEnabled
                  ? 'border-slate-200 bg-white text-slate-800'
                  : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
              }`}
            >
              {editing ? (
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={() => handleToggleStep(idx)}
                  className="mt-0.5 rounded border-slate-300"
                />
              ) : (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    step.status === 'completed'
                      ? 'text-teal-600'
                      : step.status === 'running'
                      ? 'text-sky-600'
                      : 'text-slate-300'
                  }`}
                />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {idx + 1}. {step.title}
                  </span>
                  {step.agent && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {step.agent}
                    </span>
                  )}
                </div>
                {step.description && <p className="mt-0.5 text-slate-500">{step.description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

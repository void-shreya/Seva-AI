import { useState } from 'react';
import { Wrench, ChevronDown, ChevronUp, Clock, RotateCcw } from 'lucide-react';
import AgentStatus from './AgentStatus';
import ToolObservation from './ToolObservation';

export default function ToolCallCard({ event }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {event.step_name || event.stepName}
              </span>
              <AgentStatus status={event.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Agent: <span className="font-medium text-slate-700">{event.agent_name || event.agentName}</span>
              {(event.tool_name || event.toolName) && (
                <>
                  {' '}
                  • Tool:{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-navy-800">
                    {event.tool_name || event.toolName}
                  </code>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          {(event.retry_count ?? event.retryCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-amber-800 font-medium">
              <RotateCcw className="h-3 w-3" />
              Retry {event.retry_count ?? event.retryCount}
            </span>
          )}
          {(event.duration_ms ?? event.durationMs) !== undefined &&
            (event.duration_ms ?? event.durationMs) !== null && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {event.duration_ms ?? event.durationMs} ms
              </span>
            )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Toggle tool details"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <ToolObservation
        observation={event.observation}
        errorDetails={event.error_details || event.errorDetails}
      />

      {expanded && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
          {(event.input_summary || event.inputSummary) && (
            <div>
              <p className="font-semibold text-slate-700">Input Summary</p>
              <p className="text-slate-600 mt-0.5">{event.input_summary || event.inputSummary}</p>
            </div>
          )}
          {event.metadata && Object.keys(event.metadata).length > 0 && (
            <div>
              <p className="font-semibold text-slate-700">Structured Metadata</p>
              <pre className="mt-1 overflow-x-auto text-[11px] text-slate-600">
                {JSON.stringify(event.metadata, null, 2)}
              </pre>
            </div>
          )}
          <p className="text-[11px] text-slate-400">
            Timestamp: {new Date(event.executed_at || event.timestamp || event.created_at).toLocaleString('en-IN')}
          </p>
        </div>
      )}
    </div>
  );
}

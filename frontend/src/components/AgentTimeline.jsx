import ToolCallCard from './ToolCallCard';

export default function AgentTimeline({ events = [] }) {
  if (!events.length) {
    return (
      <p className="text-sm text-slate-500 py-4 text-center">
        No execution trace events recorded yet for this session.
      </p>
    );
  }

  return (
    <div className="relative space-y-3 pl-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {events.map((evt, idx) => (
        <div key={evt.id || `${evt.timestamp}-${idx}`} className="relative">
          <span
            className={`absolute -left-[13px] top-5 h-2.5 w-2.5 rounded-full ring-4 ring-slate-50 ${
              evt.status === 'completed'
                ? 'bg-teal-500'
                : evt.status === 'failed'
                ? 'bg-red-500'
                : evt.status === 'running'
                ? 'bg-sky-500 animate-pulse'
                : 'bg-amber-500'
            }`}
          />
          <ToolCallCard event={evt} />
        </div>
      ))}
    </div>
  );
}

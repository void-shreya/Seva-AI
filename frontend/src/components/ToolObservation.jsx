export default function ToolObservation({ observation, errorDetails }) {
  if (!observation && !errorDetails) return null;

  return (
    <div
      className={`mt-2 rounded-lg border px-3 py-2 text-xs ${
        errorDetails
          ? 'border-red-200 bg-red-50/70 text-red-800'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      <span className="font-semibold">{errorDetails ? 'Error: ' : 'Observation: '}</span>
      <span>{errorDetails || observation}</span>
    </div>
  );
}

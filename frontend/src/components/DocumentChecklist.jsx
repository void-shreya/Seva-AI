import { CheckCircle2, AlertTriangle } from 'lucide-react';

export default function DocumentChecklist({ items = [] }) {
  if (!items.length) return null;

  return (
    <div className="space-y-2">
      {items.map((item, idx) => {
        const available = item.status === 'available' || item.available === true;
        return (
          <div
            key={item.category || idx}
            className={`flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
              available
                ? 'border-teal-200 bg-teal-50/50 text-slate-800'
                : 'border-amber-200 bg-amber-50/50 text-slate-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {available ? (
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold capitalize">
                  {(item.label || item.category || 'Document').replace(/_/g, ' ')}
                </p>
                {item.notes && <p className="text-slate-600 mt-0.5">{item.notes}</p>}
              </div>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                available ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {available ? 'Ready' : 'Missing'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

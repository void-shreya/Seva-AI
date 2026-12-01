import { Loader2 } from 'lucide-react';

export default function LoadingState({ label = 'Loading...', compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-6' : 'py-12'}`}>
      <Loader2 className="h-7 w-7 animate-spin text-navy-700 mb-3" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

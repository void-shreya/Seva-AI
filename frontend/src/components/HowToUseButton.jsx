import { useState } from 'react';
import { HelpCircle, X, Lightbulb, CheckCircle2 } from 'lucide-react';

export default function HowToUseButton({
  featureTitle,
  purpose,
  steps = [],
  tip,
  buttonLabel = 'How to use',
  variant = 'light',
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`no-print inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
          variant === 'dark'
            ? 'border-white/25 bg-white/10 text-teal-200 hover:bg-white/20'
            : 'border-navy-200 bg-navy-50/80 text-navy-800 hover:bg-navy-100 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-slate-700'
        }`}
        aria-label={`How to use ${featureTitle}`}
      >
        <HelpCircle className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
        <span>{buttonLabel}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950 dark:border-teal-800 dark:text-teal-300">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    Feature Guide
                  </span>
                  <h3 className="text-base font-bold text-navy-950 dark:text-white">
                    {featureTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-ivory-100/80 border border-ivory-200 p-3.5 dark:bg-slate-800/80 dark:border-slate-700">
                <p className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-indigo-300 mb-1">
                  What is this used for?
                </p>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-xs sm:text-sm">
                  {purpose}
                </p>
              </div>

              {steps.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    How to use it
                  </p>
                  <ol className="space-y-2">
                    {steps.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-800 dark:bg-indigo-600 text-[11px] font-bold text-white mt-0.5">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {tip && (
                <div className="flex items-start gap-2 rounded-xl border border-saffron-100 bg-saffron-50 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <Lightbulb className="h-4 w-4 text-saffron-600 dark:text-saffron-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Tip:</strong> {tip}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-primary py-2 px-4 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Got it</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

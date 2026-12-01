import { CheckCircle2, XCircle, HelpCircle, ExternalLink } from 'lucide-react';
import { getSchemePortalUrl } from '../services/schemePortal';

const BADGE_STYLE = {
  'Potentially eligible': 'bg-teal-50 text-teal-800 border-teal-200',
  'Potentially ineligible': 'bg-red-50 text-red-800 border-red-200',
  'More information required': 'bg-amber-50 text-amber-800 border-amber-200',
  'Unable to verify': 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function EligibilityCard({ assessment }) {
  const sourceUrl = getSchemePortalUrl(assessment.schemeSlug, assessment.sourceUrl);
  const statusStyle =
    BADGE_STYLE[assessment.status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-navy-950">{assessment.schemeName}</h3>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
            >
              <span>Official Source Reference</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle}`}>
          {assessment.status}
        </span>
      </div>

      {assessment.explanation && (
        <p className="text-sm text-slate-600 leading-relaxed">{assessment.explanation}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-3">
          <p className="font-semibold text-teal-800 mb-1.5 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Satisfied ({assessment.satisfied?.length || 0})
          </p>
          <ul className="space-y-1 text-slate-700">
            {(assessment.satisfied || []).map((c, i) => (
              <li key={i}>• {c}</li>
            ))}
            {!assessment.satisfied?.length && <li className="text-slate-400">None verified yet</li>}
          </ul>
        </div>

        <div className="rounded-lg border border-red-100 bg-red-50/50 p-3">
          <p className="font-semibold text-red-800 mb-1.5 flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5" />
            Unsatisfied ({assessment.unsatisfied?.length || 0})
          </p>
          <ul className="space-y-1 text-slate-700">
            {(assessment.unsatisfied || []).map((c, i) => (
              <li key={i}>• {c}</li>
            ))}
            {!assessment.unsatisfied?.length && <li className="text-slate-400">None flagged</li>}
          </ul>
        </div>

        <div className="rounded-lg border border-amber-100 bg-amber-50/50 p-3">
          <p className="font-semibold text-amber-800 mb-1.5 flex items-center gap-1">
            <HelpCircle className="h-3.5 w-3.5" />
            Unknown ({assessment.unknown?.length || 0})
          </p>
          <ul className="space-y-1 text-slate-700">
            {(assessment.unknown || []).map((c, i) => (
              <li key={i}>• {c}</li>
            ))}
            {!assessment.unknown?.length && <li className="text-slate-400">All criteria checked</li>}
          </ul>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-2.5">
        Preliminary AI-assisted check only. Official eligibility is confirmed solely by the
        administering government department.
      </p>
    </div>
  );
}

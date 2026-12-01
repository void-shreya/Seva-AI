import { X, ExternalLink, FileText, CheckCircle2 } from 'lucide-react';
import SourceCitation from './SourceCitation';
import SchemeApplicationPrep from './SchemeApplicationPrep';
import { useState } from 'react';
import { getSchemePortalUrl } from '../services/schemePortal';

export default function SchemeDetails({ scheme, onClose }) {
  const [preparingApplication, setPreparingApplication] = useState(false);
  if (!scheme) return null;
  const requiredDocs = Array.isArray(scheme.required_documents) ? scheme.required_documents : [];
  const criteria = Array.isArray(scheme.scheme_criteria) ? scheme.scheme_criteria : [];
  const portalUrl = getSchemePortalUrl(scheme);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              {scheme.level === 'state' ? `State Scheme • ${scheme.state_applicability}` : 'Central Government Scheme'}
            </span>
            <h2 className="mt-1 text-xl font-bold text-navy-950">{scheme.name}</h2>
            {scheme.name_hi && <p className="text-sm text-slate-500 mt-0.5">{scheme.name_hi}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close scheme details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          <div>
            <h3 className="font-semibold text-slate-900">Overview</h3>
            <p className="mt-1 text-slate-600 leading-relaxed">{scheme.description}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Target Beneficiaries</p>
              <p className="mt-1 text-slate-800">{scheme.target_beneficiaries}</p>
            </div>
            <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
              <p className="text-xs font-semibold text-teal-800 uppercase">Benefits</p>
              <p className="mt-1 text-slate-800">{scheme.benefits_summary}</p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2">Structured Eligibility Criteria</h3>
            {criteria.length > 0 ? (
              <ul className="space-y-2">
                {criteria.map((c) => (
                  <li key={c.id || c.criterion_key} className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 text-xs">
                Refer to the official portal guidelines for full eligibility rules.
              </p>
            )}
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2">Required Documents</h3>
            <div className="flex flex-wrap gap-2">
              {requiredDocs.map((doc) => (
                <span
                  key={doc}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <FileText className="h-3.5 w-3.5 text-navy-700" />
                  {doc.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">Application Procedure</h3>
            <p className="mt-1 text-slate-600 leading-relaxed">{scheme.application_process}</p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
            This registry may be incomplete or out of date. Confirm all eligibility rules,
            amounts, and deadlines on the official portal before applying.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <SourceCitation
              url={portalUrl}
              portalName={scheme.source_portal}
              verified={scheme.is_verified_source}
              schemeSlug={scheme.slug}
            />
            <a
              href={portalUrl || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              <span>{portalUrl ? 'Apply on Official Portal' : 'Portal link unavailable'}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setPreparingApplication(true)} className="btn-primary">
              Start Application
            </button>
          </div>
        </div>
      </div>
      {preparingApplication && (
        <SchemeApplicationPrep scheme={scheme} onClose={() => setPreparingApplication(false)} />
      )}
    </div>
  );
}

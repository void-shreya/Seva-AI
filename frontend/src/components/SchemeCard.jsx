import { ExternalLink, MapPin, Tag, ArrowRight } from 'lucide-react';
import SourceCitation from './SourceCitation';
import { getSchemePortalUrl } from '../services/schemePortal';

export default function SchemeCard({ scheme, onSelect }) {
  const portalUrl = getSchemePortalUrl(scheme);
  return (
    <div className="card p-5 flex flex-col justify-between hover:border-navy-300 transition-colors">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-navy-50 px-2.5 py-0.5 text-xs font-medium text-navy-800">
            <Tag className="h-3 w-3" />
            {scheme.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            <MapPin className="h-3 w-3 text-teal-600" />
            {scheme.state_applicability}
          </span>
        </div>

        <h3 className="text-base font-semibold text-navy-950 leading-snug">{scheme.name}</h3>
        <p className="mt-1 text-xs font-medium text-slate-500">{scheme.ministry_or_department}</p>
        <p className="mt-2.5 text-sm text-slate-600 line-clamp-3">{scheme.description}</p>

        <div className="mt-3 rounded-lg bg-teal-50/70 border border-teal-100 p-3">
          <p className="text-xs font-semibold text-teal-800">Benefits listed in source record</p>
          <p className="mt-0.5 text-xs text-slate-700">{scheme.benefits_summary}</p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
        <SourceCitation
          url={portalUrl}
          schemeSlug={scheme.slug}
          portalName={scheme.source_portal}
          verified={scheme.is_verified_source}
        />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(scheme)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
          >
            <span>View eligibility &amp; documents</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <a
            href={portalUrl || undefined}
            aria-disabled={!portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
          >
            <span>{portalUrl ? 'Official Portal' : 'Portal link unavailable'}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

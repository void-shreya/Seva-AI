import { ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getSchemePortalUrl } from '../services/schemePortal';

export default function SourceCitation({ url, portalName, verified = false, schemeSlug }) {
  const portalUrl = getSchemePortalUrl(schemeSlug, url);
  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
      {verified ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
      )}
      <span className="font-medium text-slate-700">
        {verified ? `${portalName || 'Government portal'} domain` : 'Source needs review'}
      </span>
      {portalUrl && (
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline"
        >
          <span>Visit portal</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

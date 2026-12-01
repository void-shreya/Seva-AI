import { ExternalLink, Calendar, FileCheck2 } from 'lucide-react';
import EligibilityCard from './EligibilityCard';
import DocumentChecklist from './DocumentChecklist';
import SourceCitation from './SourceCitation';
import { getSchemePortalUrl } from '../services/schemePortal';

export default function ReportCard({ report }) {
  if (!report) return null;

  return (
    <div className="card p-6 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
            <FileCheck2 className="h-4 w-4" />
            <span>Application Readiness Report</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(report.created_at).toLocaleString('en-IN')}
          </span>
        </div>
        <h2 className="mt-2 text-xl font-bold text-navy-950">{report.title}</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{report.summary}</p>
      </div>

      {/* Preliminary Eligibility Assessments */}
      {Array.isArray(report.eligibility_assessments) && report.eligibility_assessments.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Preliminary Eligibility Findings</h3>
          <div className="space-y-4">
            {report.eligibility_assessments.map((assessment, idx) => (
              <EligibilityCard key={idx} assessment={assessment} />
            ))}
          </div>
        </div>
      )}

      {/* Document Readiness Checklist */}
      {Array.isArray(report.document_checklist) && report.document_checklist.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Document Readiness Checklist</h3>
          <DocumentChecklist items={report.document_checklist} />
        </div>
      )}

      {/* Missing Info */}
      {Array.isArray(report.missing_information) && report.missing_information.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs">
          <h3 className="font-bold text-amber-900 mb-1.5">Missing Information to Confirm</h3>
          <ul className="list-disc pl-4 space-y-1 text-amber-800">
            {report.missing_information.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Next Steps */}
      {Array.isArray(report.next_steps) && report.next_steps.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Recommended Next Steps</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700">
            {report.next_steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Official Links & Source Citations */}
      {Array.isArray(report.official_links) && report.official_links.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Official Application Portals</h3>
          <div className="flex flex-wrap gap-2">
            {report.official_links.map((link, idx) => (
              <a
                key={idx}
                href={getSchemePortalUrl(link.slug, link.url) || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-100"
              >
                <span>{link.label || link.portal || link.url}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(report.source_citations) && report.source_citations.length > 0 && (
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Source Citations
          </h3>
          <div className="flex flex-wrap gap-2">
            {report.source_citations.map((src, idx) => (
              <SourceCitation
                key={idx}
                url={src.url}
                portalName={src.portal}
                verified={src.verified === true}
                schemeSlug={src.slug}
              />
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
        {report.disclaimer ||
          'Preliminary AI-assisted readiness report. Official eligibility and approval are determined solely by the respective government authority.'}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, Printer, Copy, Check } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ReportCard from '../components/ReportCard';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import HowToUseButton from '../components/HowToUseButton';
import { reportApi } from '../services/api';

export default function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [reports, setReports] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('reportId') || '');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportApi.list();
      const list = res.data?.reports || [];
      setReports(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load readiness reports.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const activeReport = reports.find((r) => r.id === selectedId) || reports[0];

  const handleCopyChecklist = async () => {
    if (!activeReport) return;
    const docs = (activeReport.document_checklist || [])
      .map((d) => `- [${d.status === 'available' ? 'READY' : 'MISSING'}] ${d.label || d.category}`)
      .join('\n');
    const links = (activeReport.official_links || [])
      .map((l) => `- ${l.label}: ${l.url}`)
      .join('\n');
    const text = `${activeReport.title}\n\n${activeReport.summary}\n\nDocuments:\n${docs || 'None'}\n\nOfficial Links:\n${links || 'None'}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Readiness Reports</h1>
            <p className="text-sm text-slate-600 mt-1">
              Revisit personalized scheme reports, eligibility breakdowns, and official links.
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <HowToUseButton
              featureTitle="Readiness Reports"
              purpose="Shows your complete personalized report with preliminary eligibility results, missing documents, and official application portals."
              steps={[
                'Select any past report from the dropdown if you have multiple sessions.',
                'Click "Copy Checklist" to save your document list or "Print / Save PDF" to carry it to a CSC centre.',
              ]}
            />
            {activeReport && (
              <>
                <button type="button" onClick={handleCopyChecklist} className="btn-secondary py-2 px-3 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Checklist'}</span>
                </button>
                <button type="button" onClick={() => window.print()} className="btn-primary py-2 px-3 text-xs">
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </>
            )}
            {reports.length > 0 && (
              <select
                value={activeReport?.id || ''}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setSearchParams({ reportId: e.target.value });
                }}
                className="input-field py-2 text-xs max-w-[260px]"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading your saved reports..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadReports} />
        ) : !activeReport ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No application-readiness reports yet"
            description="Complete a discovery workflow in the AI Assistant to generate and save a personalized readiness report."
          />
        ) : (
          <ReportCard report={activeReport} />
        )}
      </div>
    </DashboardLayout>
  );
}

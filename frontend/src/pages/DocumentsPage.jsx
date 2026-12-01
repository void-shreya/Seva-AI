import { useCallback, useEffect, useState } from 'react';
import { FileText, Trash2, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import DocumentUploader from '../components/DocumentUploader';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import HowToUseButton from '../components/HowToUseButton';
import { documentApi } from '../services/api';

const CORE_DOC_CATEGORIES = [
  { key: 'identity_proof', label: 'Identity Proof' },
  { key: 'income_certificate', label: 'Income Certificate' },
  { key: 'domicile_certificate', label: 'Domicile Certificate' },
  { key: 'caste_certificate', label: 'Caste Certificate' },
  { key: 'bank_passbook', label: 'Bank Passbook' },
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await documentApi.list();
      setDocuments(res.data?.documents || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async (formData) => {
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      await documentApi.upload(formData, (evt) => {
        if (evt.total) {
          setProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Document upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this PDF from your document center?')) return;
    try {
      await documentApi.remove(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete document.');
    }
  };

  const handleOpen = async (documentId) => {
    setError('');
    const previewWindow = window.open('about:blank', '_blank');
    if (!previewWindow) {
      setError('Allow pop-ups for SEVA AI to open your private PDF.');
      return;
    }

    previewWindow.opener = null;
    previewWindow.document.title = 'Opening private document…';
    setOpeningId(documentId);
    try {
      const response = await documentApi.getById(documentId);
      const signedUrl = response.data?.document?.signed_url;
      if (!signedUrl) throw new Error('A temporary document link could not be created.');
      previewWindow.location.replace(signedUrl);
    } catch (err) {
      previewWindow.close();
      setError(err.response?.data?.message || err.message || 'Could not open this document.');
    } finally {
      setOpeningId('');
    }
  };

  const uploadedCategories = new Set(documents.map((d) => d.document_category));
  const readyCoreCount = CORE_DOC_CATEGORIES.filter((c) => uploadedCategories.has(c.key)).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Document Center</h1>
            <p className="text-sm text-slate-600 mt-1">
              Upload PDF certificates privately so SEVA AI can check your application readiness.
            </p>
          </div>
          <HowToUseButton
            featureTitle="Document Center"
            purpose="Privately stores your PDF certificates and checks whether they are readable and ready for government scheme checklists."
            steps={[
              'Pick the matching document category (e.g., Income Certificate or Domicile).',
              'Choose a PDF file under 10 MB and click "Upload & Analyze".',
              'Track your Core Readiness Meter below to see which common documents are still missing.',
            ]}
            tip="Uploading a PDF checks readability and completeness; official authenticity is still verified by government portals."
          />
        </div>

        {/* Simple Document Readiness Progress Meter */}
        <div className="card p-5 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-navy-950">Core Document Readiness Meter</h2>
              <p className="text-xs text-slate-500">
                {readyCoreCount} of {CORE_DOC_CATEGORIES.length} commonly required documents uploaded
              </p>
            </div>
            <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-0.5 text-xs font-bold text-teal-800">
              {Math.round((readyCoreCount / CORE_DOC_CATEGORIES.length) * 100)}% Ready
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${(readyCoreCount / CORE_DOC_CATEGORIES.length) * 100}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CORE_DOC_CATEGORIES.map((c) => {
              const hasIt = uploadedCategories.has(c.key);
              return (
                <span
                  key={c.key}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    hasIt
                      ? 'border-teal-200 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-ivory-50 text-slate-500'
                  }`}
                >
                  {hasIt ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  )}
                  {c.label}
                </span>
              );
            })}
          </div>
        </div>

        <DocumentUploader onUpload={handleUpload} uploading={uploading} progress={progress} />

        {error && <ErrorState message={error} onRetry={loadDocuments} />}

        {loading ? (
          <LoadingState label="Loading your private documents..." />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents uploaded yet"
            description="Upload income, domicile, caste, or academic PDFs above to analyze readiness against scheme checklists."
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Uploaded Documents ({documents.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-navy-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{doc.file_name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Category:{' '}
                        <span className="capitalize font-medium text-slate-700">
                          {doc.document_category.replace(/_/g, ' ')}
                        </span>{' '}
                        • {(doc.file_size_bytes / 1024).toFixed(1)} KB
                      </p>
                      {doc.readiness_notes && (
                        <p className="text-xs text-slate-600 mt-1">{doc.readiness_notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpen(doc.id)}
                      disabled={openingId === doc.id}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50 dark:text-indigo-300 dark:hover:bg-slate-800"
                      aria-label={`Open ${doc.file_name}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{openingId === doc.id ? 'Opening…' : 'Open PDF'}</span>
                    </button>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        doc.processing_status === 'analyzed'
                          ? 'bg-teal-50 text-teal-800'
                          : doc.processing_status === 'failed'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {doc.processing_status === 'analyzed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {doc.processing_status}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

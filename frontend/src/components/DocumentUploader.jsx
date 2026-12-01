import { useState } from 'react';
import { UploadCloud, FileText, AlertCircle } from 'lucide-react';

const DOCUMENT_CATEGORIES = [
  { value: 'identity_proof', label: 'Identity Proof (Aadhaar / Voter ID / PAN)' },
  { value: 'income_certificate', label: 'Income Certificate' },
  { value: 'domicile_certificate', label: 'Domicile / Residence Certificate' },
  { value: 'caste_certificate', label: 'Caste / Category Certificate' },
  { value: 'academic_marksheet', label: 'Academic Marksheet' },
  { value: 'bonafide_certificate', label: 'College Bonafide / Admission Letter' },
  { value: 'bank_passbook', label: 'Bank Passbook (DBT Linked)' },
  { value: 'land_record', label: 'Land Record (Khatauni / Bhu-Abhilekh)' },
  { value: 'bpl_card', label: 'BPL / Ration Card' },
  { value: 'disability_certificate', label: 'Disability (UDID) Certificate' },
  { value: 'other', label: 'Other Supporting PDF' },
];

export default function DocumentUploader({ onUpload, uploading = false, progress = 0 }) {
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('income_certificate');
  const [validationError, setValidationError] = useState('');

  const handleFileChange = (e) => {
    setValidationError('');
    const picked = e.target.files?.[0];
    if (!picked) return;

    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setValidationError('Only PDF files (.pdf) are supported right now.');
      setFile(null);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setValidationError('File size must not exceed 10 MB.');
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || uploading) return;
    const formData = new FormData();
    formData.append('document', file);
    formData.append('category', category);
    await onUpload(formData);
    setFile(null);
  };

  return (
    <form onSubmit={handleSubmit} className="card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <UploadCloud className="h-5 w-5 text-navy-800" />
        <h2 className="text-base font-semibold text-slate-900">Upload Supporting PDF</h2>
      </div>

      {validationError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="document-category" className="block text-xs font-medium text-slate-700 mb-1">Document Category</label>
          <select
            id="document-category"
            className="input-field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="document-file" className="block text-xs font-medium text-slate-700 mb-1">
            Select PDF File (Max 10 MB)
          </label>
          <input
            id="document-file"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-navy-800 hover:file:bg-navy-100"
          />
        </div>
      </div>

      {file && (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <FileText className="h-4 w-4 text-navy-700" />
            <span className="font-medium">{file.name}</span>
            <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
        </div>
      )}

      {uploading && (
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-teal-600 h-2 transition-all"
            style={{ width: `${Math.max(progress, 15)}%` }}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] text-slate-500">
          Stored privately per user. Uploaded files are parsed for readiness, not verified as
          officially authentic.
        </p>
        <button type="submit" disabled={!file || uploading} className="btn-primary shrink-0">
          {uploading ? `Uploading ${progress}%` : 'Upload & Analyze'}
        </button>
      </div>
    </form>
  );
}

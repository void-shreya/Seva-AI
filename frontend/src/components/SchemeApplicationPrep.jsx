import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, FileText, LoaderCircle, X } from 'lucide-react';
import { documentApi, userApi } from '../services/api';
import { getSchemePortalUrl } from '../services/schemePortal';

const PROFILE_FIELDS = [
  ['fullName', 'Full name'],
  ['state', 'State / UT'],
  ['district', 'District'],
  ['age', 'Age'],
  ['gender', 'Gender'],
  ['annualFamilyIncome', 'Annual family income (INR)'],
  ['socialCategory', 'Social category'],
  ['educationLevel', 'Education level'],
  ['employmentCategory', 'Employment / occupation'],
];

const normalize = (value = '') => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function displayDocumentName(value) {
  return String(value || 'Supporting document').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getDocumentSuggestions(document) {
  const savedSuggestions = document?.extracted_metadata?.suggested_fields;
  if (savedSuggestions && Object.keys(savedSuggestions).length) return savedSuggestions;
  const text = document?.extracted_metadata?.preview || '';
  const suggestions = {};
  const labeledPatterns = {
    fullName: /(?:applicant\s+name|name\s+of\s+applicant|candidate\s+name|name)\s*[:\-]\s*([a-z][a-z .]{1,70}?)(?=\s+(?:father|mother|date|dob|gender|address|district|state|category|caste|income)\b|$)/i,
    district: /district\s*[:\-]\s*([a-z][a-z .]{1,40}?)(?=\s+(?:state|pin|pincode|village|tehsil|block|address)\b|$)/i,
    state: /state\s*[:\-]\s*([a-z][a-z .]{1,40}?)(?=\s+(?:district|pin|pincode|village|tehsil|block|address)\b|$)/i,
  };
  Object.entries(labeledPatterns).forEach(([field, pattern]) => {
    const value = text.match(pattern)?.[1]?.trim().replace(/[ .:-]+$/, '');
    if (value) suggestions[field] = { value: value.replace(/\b\w/g, (char) => char.toUpperCase()), needs_review: true };
  });
  const income = text.match(/(?:annual\s+family\s+income|family\s+income|annual\s+income|total\s+income)\s*[:\-]?\s*(?:inr|rs\.?|₹)?\s*([\d,]{3,})/i)?.[1]?.replace(/,/g, '');
  if (income && Number.isSafeInteger(Number(income))) suggestions.annualFamilyIncome = { value: Number(income), needs_review: true };
  const category = text.match(/(?:social\s+)?category\s*[:\-]?\s*(general|obc|sc|st|ews)\b/i)?.[1];
  if (category) suggestions.socialCategory = { value: ['obc', 'sc', 'st', 'ews'].includes(category.toLowerCase()) ? category.toUpperCase() : 'General', needs_review: true };
  const gender = text.match(/gender\s*[:\-]?\s*(male|female|transgender)\b/i)?.[1];
  if (gender) suggestions.gender = { value: gender[0].toUpperCase() + gender.slice(1).toLowerCase(), needs_review: true };
  return suggestions;
}

export default function SchemeApplicationPrep({ scheme, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState({});
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [touchedFields, setTouchedFields] = useState({});
  const [autoFilledFields, setAutoFilledFields] = useState({});

  useEffect(() => {
    let active = true;
    Promise.all([userApi.getProfile(), documentApi.list()])
      .then(([profileResponse, docsResponse]) => {
        if (!active) return;
        const data = profileResponse.data || {};
        const user = data.user || {};
        const savedProfile = data.profile || {};
        setProfile({ ...savedProfile, fullName: user.fullName || '' });
        const items = docsResponse.data?.documents || [];
        setDocuments(items);

        const initialSelections = {};
        (Array.isArray(scheme.required_documents) ? scheme.required_documents : []).forEach((required) => {
          const requiredKey = normalize(required);
          const match = items.find((doc) => normalize(doc.document_category) === requiredKey);
          if (match) initialSelections[required] = match.id;
        });
        setSelectedDocs(initialSelections);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load your profile and document list.');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [scheme]);

  const requirements = useMemo(
    () => Array.isArray(scheme.required_documents) ? scheme.required_documents : [],
    [scheme.required_documents]
  );
  const extractedSuggestions = useMemo(() => {
    const suggestions = {};
    requirements.forEach((requirement) => {
      const document = documents.find((doc) => doc.id === selectedDocs[requirement]);
      const fields = getDocumentSuggestions(document);
      Object.entries(fields).forEach(([field, suggestion]) => {
        if (suggestion?.value !== undefined && suggestion?.value !== '' && !suggestions[field]) {
          suggestions[field] = { ...suggestion, fileName: document.file_name };
        }
      });
    });
    return suggestions;
  }, [documents, requirements, selectedDocs]);
  const missingRequirements = requirements.filter((requirement) => !selectedDocs[requirement]);
  const portalUrl = getSchemePortalUrl(scheme);
  const hasOfficialPortal = isHttpsUrl(portalUrl);

  useEffect(() => {
    const available = Object.entries(extractedSuggestions).filter(([field, suggestion]) =>
      !touchedFields[field] && (profile[field] === undefined || profile[field] === null || String(profile[field]).trim() === '') && suggestion?.value !== undefined
    );
    if (!available.length) return;
    setProfile((current) => {
      const next = { ...current };
      available.forEach(([field, suggestion]) => {
        if (next[field] === undefined || next[field] === null || String(next[field]).trim() === '') next[field] = suggestion.value;
      });
      return next;
    });
    setAutoFilledFields((current) => {
      const next = { ...current };
      available.forEach(([field, suggestion]) => { next[field] = suggestion.fileName; });
      return next;
    });
  }, [extractedSuggestions, profile, touchedFields]);

  const openDocument = async (id) => {
    setError('');
    setOpeningId(id);
    const preview = window.open('about:blank', '_blank');
    if (!preview) {
      setError('Allow pop-ups to open your private document.');
      setOpeningId('');
      return;
    }
    preview.opener = null;
    try {
      const response = await documentApi.getById(id);
      const url = response.data?.document?.signed_url;
      if (!url) throw new Error('A temporary document link could not be created.');
      preview.location.replace(url);
    } catch (err) {
      preview.close();
      setError(err.response?.data?.message || err.message || 'Could not open the document.');
    } finally {
      setOpeningId('');
    }
  };

  const continueToPortal = () => {
    if (!confirmed || !hasOfficialPortal) return;
    window.open(portalUrl, '_blank', 'noopener,noreferrer');
  };

  const applySuggestion = (field, value) => {
    setTouchedFields((current) => ({ ...current, [field]: true }));
    setProfile((current) => ({ ...current, [field]: value }));
    setAutoFilledFields((current) => ({ ...current, [field]: undefined }));
    setProfileSaved(false);
  };

  const saveReviewedProfile = async () => {
    const payload = {};
    PROFILE_FIELDS.forEach(([field]) => {
      const value = profile[field];
      if (value === undefined || value === null || String(value).trim() === '') return;
      if (field === 'age' || field === 'annualFamilyIncome') payload[field] = Number(value);
      else if (field === 'gender') {
        const normalized = String(value).toLowerCase();
        payload[field] = ['male', 'female', 'other', 'prefer_not_to_say'].includes(normalized) ? normalized : undefined;
      } else payload[field] = String(value).trim();
    });
    if (!Object.keys(payload).length) {
      setError('Add at least one profile detail before saving.');
      return;
    }
    setSavingProfile(true);
    setError('');
    try {
      await userApi.updateProfile(payload);
      setProfileSaved(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save reviewed details to your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="application-prep-title">
      <div className="card max-h-[94vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-700">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">Application preparation</p>
            <h2 id="application-prep-title" className="mt-1 text-xl font-bold text-navy-950 dark:text-white">{scheme.name}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Review your details and gather the listed PDFs before continuing.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close application preparation">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-600 dark:text-slate-300" role="status"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading your saved details and documents…</div>
        ) : (
          <div className="mt-5 space-y-6">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}

            <section>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Saved details to review</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Saved profile values are prefilled. Blank fields are automatically filled when matching text is found in your selected PDFs; review any highlighted values before continuing.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {PROFILE_FIELDS.map(([key, label]) => (
                  <label key={key} className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {label}
                    <input
                      className="input-field mt-1"
                      type={key === 'age' || key === 'annualFamilyIncome' ? 'number' : 'text'}
                      min={key === 'age' || key === 'annualFamilyIncome' ? 0 : undefined}
                      value={profile[key] ?? ''}
                      onChange={(event) => {
                        setTouchedFields((current) => ({ ...current, [key]: true }));
                        setProfile((current) => ({ ...current, [key]: event.target.value }));
                        setAutoFilledFields((current) => ({ ...current, [key]: undefined }));
                        setProfileSaved(false);
                      }}
                      placeholder="Not provided"
                    />
                    {autoFilledFields[key] && <span className="mt-1 block text-[11px] font-medium text-teal-700 dark:text-teal-300">Auto-filled from {autoFilledFields[key]} — please verify</span>}
                  </label>
                ))}
              </div>
              {Object.keys(extractedSuggestions).length > 0 && (
                <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50/60 p-3 dark:border-teal-900 dark:bg-teal-950/30">
                  <p className="text-xs font-semibold text-teal-900 dark:text-teal-200">Possible details found in your selected PDFs</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">These are local text matches and can be wrong. Review each one before using it.</p>
                  <div className="mt-2 space-y-2">
                    {Object.entries(extractedSuggestions).map(([field, suggestion]) => {
                      const label = PROFILE_FIELDS.find(([key]) => key === field)?.[1] || displayDocumentName(field);
                      return (
                        <div key={field} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/80 px-3 py-2 text-xs dark:bg-slate-900/70">
                          <span className="text-slate-700 dark:text-slate-200"><strong>{label}:</strong> {suggestion.value} <span className="text-slate-500">from {suggestion.fileName}</span></span>
                          <button type="button" onClick={() => applySuggestion(field, suggestion.value)} className="font-semibold text-teal-700 underline dark:text-teal-300">Use this value</button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Save reviewed details to reuse them for future scheme checklists.</p>
                <button type="button" onClick={saveReviewedProfile} disabled={savingProfile} className="btn-secondary px-3 py-2 text-xs">{savingProfile ? 'Saving…' : profileSaved ? 'Profile details saved' : 'Save reviewed details'}</button>
              </div>
            </section>

            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Required documents</h3>
                <a href="/documents" className="text-xs font-semibold text-teal-700 underline dark:text-teal-300">Open Document Center</a>
              </div>
              {requirements.length === 0 ? (
                <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">This scheme record does not list required documents. Confirm the list on the official portal.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {requirements.map((requirement) => {
                    const categoryKey = normalize(requirement);
                    const matches = documents.filter((doc) => normalize(doc.document_category) === categoryKey);
                    const selectedDocument = matches.find((doc) => doc.id === selectedDocs[requirement]);
                    return (
                      <div key={requirement} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-2">
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
                          <div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{displayDocumentName(requirement)}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{selectedDocument ? `Auto-selected: ${selectedDocument.file_name}` : 'No matching uploaded PDF'}</p>
                            {selectedDocument?.extracted_metadata?.preview && (
                              <details className="mt-2 max-w-xl">
                                <summary className="cursor-pointer text-xs font-semibold text-teal-700 dark:text-teal-300">Review extracted text</summary>
                                <p className="mt-1 whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">{selectedDocument.extracted_metadata.preview}</p>
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">This is a limited text preview. Check the original PDF for accuracy; it is not copied into portal fields.</p>
                              </details>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {matches.length > 1 && (
                            <select aria-label={`Choose ${displayDocumentName(requirement)}`} className="input-field min-w-40" value={selectedDocs[requirement] || ''} onChange={(event) => setSelectedDocs((current) => ({ ...current, [requirement]: event.target.value }))}>
                              <option value="">Choose a PDF</option>
                              {matches.map((doc) => <option key={doc.id} value={doc.id}>{doc.file_name}</option>)}
                            </select>
                          )}
                          {selectedDocument && <button type="button" onClick={() => openDocument(selectedDocument.id)} disabled={openingId === selectedDocument.id} className="btn-secondary px-3 py-2 text-xs">{openingId === selectedDocument.id ? 'Opening…' : 'Review PDF'}</button>}
                          {!selectedDocument && <span className="text-xs font-medium text-amber-700 dark:text-amber-300">Missing</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {missingRequirements.length > 0 && <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><AlertTriangle className="h-4 w-4 shrink-0" /><span>{missingRequirements.length} listed document type(s) are missing. You can still open the portal, but it may prevent submission until you provide them.</span></div>}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              SEVA AI cannot submit this application automatically: the portal may require account login, OTP/CAPTCHA, current declarations, or scheme specific forms. This step reuses your selected stored PDFs and extracts a limited set of clearly labeled text fields for your review. You must transfer details, upload documents, and submit on the official portal yourself.
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input className="mt-0.5" type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
              <span>I reviewed the displayed details and understand I must verify current rules and submit the application on the official portal.</span>
            </label>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
              <button type="button" onClick={onClose} className="btn-secondary">Close</button>
              <button type="button" onClick={continueToPortal} disabled={!confirmed || !hasOfficialPortal} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                Continue to Official Portal <ExternalLink className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

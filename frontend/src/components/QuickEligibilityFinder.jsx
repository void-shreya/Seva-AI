import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Sprout,
  Home,
  HeartPulse,
  ArrowRight,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import HowToUseButton from './HowToUseButton';

const ROLES = [
  { id: 'student', label: 'Student', icon: GraduationCap, desc: 'Scholarships & fees' },
  { id: 'farmer', label: 'Farmer', icon: Sprout, desc: 'Income & crop aid' },
  { id: 'housing', label: 'Family Housing', icon: Home, desc: 'Home support' },
  { id: 'health', label: 'Healthcare', icon: HeartPulse, desc: 'Health coverage' },
];

// This small list is a set of starting points, not an eligibility rules engine.
const SCHEME_DIRECTORY = [
  {
    role: 'student',
    state: 'Madhya Pradesh',
    name: 'MP Post-Matric Scholarships (SC / OBC / ST)',
    note: 'Criteria vary by category, course, and current department rules.',
    url: 'https://hescholarship.mp.gov.in/',
    docs: ['Income Certificate', 'Domicile Certificate', 'Caste Certificate', 'Marksheet'],
  },
  {
    role: 'student',
    state: 'All India',
    name: 'Central Sector Scheme of Scholarship (CSSS)',
    note: 'Selection depends on current merit, course, income, and application rules.',
    url: 'https://scholarships.gov.in/',
    docs: ['Identity Proof', 'Income Certificate', 'Class 12 Marksheet', 'Bank Passbook'],
  },
  {
    role: 'farmer',
    state: 'All India',
    name: 'PM-KISAN Samman Nidhi',
    note: 'Eligibility depends on land records and exclusion rules; income alone is not enough.',
    url: 'https://pmkisan.gov.in/',
    docs: ['Identity Proof', 'Land Record', 'Bank Passbook'],
  },
  {
    role: 'housing',
    state: 'All India',
    name: 'Pradhan Mantri Awas Yojana – Urban',
    note: 'Eligibility depends on the current urban program, household, and housing criteria.',
    url: 'https://pmaymis.gov.in/PMAYMIS2_2024/PmayDefault.aspx',
    docs: ['Identity Proof', 'Income Certificate', 'Household Details'],
  },
  {
    role: 'housing',
    state: 'All India',
    name: 'Pradhan Mantri Awas Yojana – Gramin',
    note: 'Selection depends on current rural housing lists and program rules.',
    url: 'https://pmayg.dord.gov.in/',
    docs: ['Identity Proof', 'Household Details', 'Relevant Rural Housing Records'],
  },
  {
    role: 'health',
    state: 'All India',
    name: 'Ayushman Bharat – PM-JAY',
    note: 'Eligibility depends on beneficiary records and state extensions; income alone is not enough.',
    url: 'https://pmjay.gov.in/',
    docs: ['Identity Proof', 'Ration or Beneficiary Details'],
  },
];

export default function QuickEligibilityFinder({ isAuthenticated = false }) {
  const [role, setRole] = useState('student');
  const [stateName, setStateName] = useState('Madhya Pradesh');

  const suggestions = useMemo(
    () =>
      SCHEME_DIRECTORY.filter(
        (item) =>
          item.role === role &&
          (item.state === 'All India' || (stateName === 'Madhya Pradesh' && item.state === stateName))
      ),
    [role, stateName]
  );

  const resetFinder = () => {
    setRole('student');
    setStateName('Madhya Pradesh');
  };

  return (
    <div className="card p-6 border-navy-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Scheme directory
          </span>
          <h3 className="text-lg font-bold text-navy-950 dark:text-white">Quick Benefit Finder</h3>
        </div>
        <div className="flex items-center gap-2">
          <HowToUseButton
            featureTitle="Quick Benefit Finder"
            purpose="Shows a few official scheme portals to explore based on the broad topic and state you select."
            steps={[
              'Choose a broad topic such as education, farming, housing, or healthcare.',
              'Select Madhya Pradesh for its state portal suggestions, or choose another state to see central schemes.',
              'Open an official portal to check the current rules and application process.',
            ]}
            tip="These suggestions do not determine eligibility. Confirm all current criteria with the department before applying."
          />
          <button
            type="button"
            onClick={resetFinder}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Reset selections"
            aria-label="Reset quick benefit finder"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
          1. Choose a topic
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ROLES.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                aria-pressed={active}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? 'border-navy-700 bg-navy-900 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-600'
                    : 'border-slate-200 bg-ivory-50 text-slate-700 hover:border-navy-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-500'
                }`}
              >
                <item.icon
                  className={`h-4 w-4 mb-1 ${active ? 'text-teal-300' : 'text-teal-600 dark:text-teal-400'}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold">{item.label}</span>
                <span className={`text-[10px] ${active ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                  {item.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="quick-finder-state" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
          2. State / UT
        </label>
        <select
          id="quick-finder-state"
          className="input-field py-2 text-xs"
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
        >
          <option value="Madhya Pradesh">Madhya Pradesh</option>
          <option value="Other">Other State / UT</option>
        </select>
      </div>

      <div className="mt-4 space-y-2.5">
        <p className="text-xs font-bold text-navy-900 dark:text-indigo-200">
          Official portals to explore ({suggestions.length})
        </p>
        {suggestions.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            This directory has no state-specific suggestions for that selection yet. Check your state government portal or myScheme for current programs.
          </div>
        ) : (
          <div className="space-y-2.5">
            {suggestions.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-slate-200 bg-ivory-50/70 p-3.5 text-xs space-y-1.5 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-navy-950 dark:text-white flex items-center gap-1.5">
                    <ArrowRight className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                  >
                    <span>Portal</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{item.note}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Common documents may include:</strong>{' '}
                  {item.docs.join(', ')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Suggestions only. Criteria and deadlines can change.
        </span>
        <Link
          to={isAuthenticated ? '/assistant' : '/register'}
          className="btn-teal py-1.5 px-3 text-xs"
        >
          <span>Ask SEVA AI</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

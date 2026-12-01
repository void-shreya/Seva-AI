import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import SchemeCard from '../components/SchemeCard';
import SchemeDetails from '../components/SchemeDetails';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import HowToUseButton from '../components/HowToUseButton';
import { schemeApi } from '../services/api';

const STATES = [
  '',
  'All India',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];
const CATEGORIES = [
  '',
  'Education & Scholarships',
  'Agriculture & Farmers',
  'Housing & Shelter',
  'Healthcare & Insurance',
];

export default function SchemesPage() {
  const [schemes, setSchemes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', state: '', category: '', level: '' });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setAppliedFilters(filters), 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const fetchSchemes = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (appliedFilters.q.trim()) params.q = appliedFilters.q.trim();
      if (appliedFilters.state) params.state = appliedFilters.state;
      if (appliedFilters.category) params.category = appliedFilters.category;
      if (appliedFilters.level) params.level = appliedFilters.level;

      const res = await schemeApi.search(params);
      if (currentRequestId === requestId.current) setSchemes(res.data?.schemes || []);
    } catch (err) {
      if (currentRequestId === requestId.current) {
        setError(err.response?.data?.message || 'Unable to load government schemes.');
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [appliedFilters]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy-950">Scheme Explorer</h1>
            <p className="text-sm text-slate-600 mt-1">
              Browse the available scheme records and follow their official portal links to confirm current eligibility.
            </p>
          </div>
          <HowToUseButton
            featureTitle="Scheme Explorer"
            purpose="Lets you search and filter the scheme records currently available in SEVA AI without starting an AI chat."
            steps={[
              'Type keywords (e.g., scholarship, farmer, housing) or filter by State, Category, or Level.',
              'Click "View eligibility & documents" to review the stored criteria and document notes. Confirm the latest rules on the official portal.',
              'Click "Official Portal" to open the government website directly.',
            ]}
          />
        </div>

        <div className="card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              aria-label="Search schemes"
              className="input-field pl-9"
              placeholder="Search schemes..."
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
          </div>

          <select
            aria-label="Filter schemes by state"
            className="input-field"
            value={filters.state}
            onChange={(e) => setFilters({ ...filters, state: e.target.value })}
          >
            <option value="">All States &amp; Central</option>
            {STATES.filter(Boolean).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter schemes by category"
            className="input-field"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">All Categories</option>
            {CATEGORIES.filter(Boolean).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter schemes by level"
            className="input-field"
            value={filters.level}
            onChange={(e) => setFilters({ ...filters, level: e.target.value })}
          >
            <option value="">Central &amp; State</option>
            <option value="central">Central Schemes</option>
            <option value="state">State Schemes</option>
          </select>
        </div>

        {loading ? (
          <LoadingState label="Retrieving scheme records..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchSchemes} />
        ) : schemes.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No matching schemes found"
            description="Try clearing filters or ask the AI Assistant to search the currently available scheme records."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {schemes.map((scheme) => (
              <SchemeCard key={scheme.id || scheme.slug} scheme={scheme} onSelect={setSelected} />
            ))}
          </div>
        )}
      </div>

      <SchemeDetails scheme={selected} onClose={() => setSelected(null)} />
    </DashboardLayout>
  );
}

import { useEffect, useState } from 'react';
import { CheckCircle2, Save, Shield, LogOut, Sun, Moon } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import HowToUseButton from '../components/HowToUseButton';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/api';

export default function ProfilePage() {
  const { logout, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    preferredLanguage: 'en',
    state: '',
    district: '',
    age: '',
    gender: '',
    educationLevel: '',
    employmentCategory: '',
    annualFamilyIncome: '',
    socialCategory: '',
    isStudent: false,
    isFarmer: false,
    isBpl: false,
    hasDisability: false,
  });

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getProfile();
      const { user, profile } = res.data;
      setForm({
        fullName: user?.fullName || '',
        preferredLanguage: user?.preferredLanguage || 'en',
        state: profile?.state || '',
        district: profile?.district || '',
        age: profile?.age ?? '',
        gender: profile?.gender || '',
        educationLevel: profile?.educationLevel || '',
        employmentCategory: profile?.employmentCategory || '',
        annualFamilyIncome: profile?.annualFamilyIncome ?? '',
        socialCategory: profile?.socialCategory || '',
        isStudent: Boolean(profile?.isStudent),
        isFarmer: Boolean(profile?.isFarmer),
        isBpl: Boolean(profile?.isBpl),
        hasDisability: Boolean(profile?.hasDisability),
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      await userApi.updateProfile({
        fullName: form.fullName,
        preferredLanguage: form.preferredLanguage,
        state: form.state || null,
        district: form.district || null,
        age: form.age === '' ? null : Number(form.age),
        gender: form.gender || null,
        educationLevel: form.educationLevel || null,
        employmentCategory: form.employmentCategory || null,
        annualFamilyIncome:
          form.annualFamilyIncome === '' ? null : Number(form.annualFamilyIncome),
        socialCategory: form.socialCategory || null,
        isStudent: form.isStudent,
        isFarmer: form.isFarmer,
        isBpl: form.isBpl,
        hasDisability: form.hasDisability,
      });
      await refreshUser();
      setSavedMsg('Profile preferences saved securely.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy-950 dark:text-white">
              Profile &amp; Settings
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Provide optional demographic context to speed up preliminary eligibility evaluations.
            </p>
          </div>
          <HowToUseButton
            featureTitle="Profile & Settings"
            purpose="Stores your basic preferences (State, District, Education, Income, Language) so agents do not have to ask the same questions repeatedly."
            steps={[
              'Fill in only the optional fields you want to share and pick English or Hindi.',
              'Click "Save Profile" to update your secure record.',
            ]}
            tip="You do not need to enter Aadhaar, PAN, or bank account numbers here."
          />
        </div>

        {loading ? (
          <LoadingState label="Loading your profile..." />
        ) : error && !form.fullName ? (
          <ErrorState message={error} onRetry={loadProfile} />
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {savedMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{savedMsg}</span>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="card p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Appearance (Theme)
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${
                    theme === 'light'
                      ? 'border-navy-800 bg-navy-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-ivory-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Sun className="h-4 w-4 text-saffron-500" />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${
                    theme === 'dark'
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-ivory-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Moon className="h-4 w-4 text-teal-400" />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>

            <div className="card p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Account &amp; Language
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    className="input-field"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="profile-language" className="block text-sm font-medium text-slate-700 mb-1">
                    Preferred Language
                  </label>
                  <select
                    id="profile-language"
                    className="input-field"
                    value={form.preferredLanguage}
                    onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="card p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Location &amp; Demographics</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-state" className="block text-sm font-medium text-slate-700 mb-1">State / UT</label>
                  <input
                    id="profile-state"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Madhya Pradesh"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="profile-district" className="block text-sm font-medium text-slate-700 mb-1">District</label>
                  <input
                    id="profile-district"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Bhopal"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="profile-age" className="block text-sm font-medium text-slate-700 mb-1">Age</label>
                  <input
                    id="profile-age"
                    type="number"
                    min={0}
                    max={120}
                    className="input-field"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="profile-income" className="block text-sm font-medium text-slate-700 mb-1">
                    Annual Family Income (INR ₹)
                  </label>
                  <input
                    id="profile-income"
                    type="number"
                    min={0}
                    className="input-field"
                    placeholder="e.g. 250000"
                    value={form.annualFamilyIncome}
                    onChange={(e) => setForm({ ...form, annualFamilyIncome: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="profile-education" className="block text-sm font-medium text-slate-700 mb-1">
                    Education Level
                  </label>
                  <select
                    id="profile-education"
                    className="input-field"
                    value={form.educationLevel}
                    onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                  >
                    <option value="">Select...</option>
                    <option value="secondary">Class 10 / Secondary</option>
                    <option value="higher_secondary_passed">Class 12 Passed</option>
                    <option value="diploma">Diploma / ITI</option>
                    <option value="undergraduate">Undergraduate (UG)</option>
                    <option value="postgraduate">Postgraduate (PG)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-category" className="block text-sm font-medium text-slate-700 mb-1">
                    Social Category
                  </label>
                  <select
                    id="profile-category"
                    className="input-field"
                    value={form.socialCategory}
                    onChange={(e) => setForm({ ...form, socialCategory: e.target.value })}
                  >
                    <option value="">Prefer not to specify</option>
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'isStudent', label: 'Currently a Student' },
                  { key: 'isFarmer', label: 'Farmer Household' },
                  { key: 'isBpl', label: 'BPL / Ration Card' },
                  { key: 'hasDisability', label: 'Person with Disability' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form[item.key]}
                      onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                      className="rounded border-slate-300 text-navy-900 focus:ring-navy-600"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="card p-5 bg-slate-50 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <Shield className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  Your profile is stored with your account. When you run an AI check, relevant
                  profile details and your goal may be sent to the configured AI service (Google
                  Gemini when enabled). Do not enter Aadhaar, bank account numbers, or other ID numbers.
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button type="button" onClick={logout} className="btn-secondary">
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}

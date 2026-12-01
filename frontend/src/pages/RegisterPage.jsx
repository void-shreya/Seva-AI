import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  ArrowLeft,
  Globe,
  FileSearch,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

function getPasswordStrength(password) {
  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  return { checks, score };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    preferredLanguage: 'en',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (strength.score < 4) {
      setError('Please satisfy all password strength requirements.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      const apiMsg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.message ||
        (err.code === 'ECONNABORTED'
          ? 'The server is taking longer than expected to start. Please wait a moment and try again.'
          : err.code === 'ERR_NETWORK'
          ? 'Could not reach the SEVA AI server. Please check your connection and try again.'
          : 'Registration failed. Please try again.');
      setError(apiMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-ivory-50 dark:bg-slate-950 transition-colors">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-10 text-white">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 border border-white/15">
              <ShieldCheck className="h-5 w-5 text-teal-400" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">SEVA AI</span>
              <p className="text-xs text-slate-300">Citizen Benefits &amp; Readiness</p>
            </div>
          </Link>

          <h2 className="mt-12 text-3xl font-bold leading-snug">
            Start your personalized welfare discovery in minutes.
          </h2>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            Create an account to save scheme discovery sessions, track document readiness, and
            revisit personalized reports anytime.
          </p>

          <div className="mt-8 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Globe className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">English &amp; हिन्दी Support</p>
                <p className="text-xs text-slate-300">
                  Describe goals and read citizen-friendly reports in your preferred language.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileSearch className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">PDF Readiness Checklists</p>
                <p className="text-xs text-slate-300">
                  Identify missing certificates before visiting an official portal or CSC.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <UserCheck className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">You Stay in Control</p>
                <p className="text-xs text-slate-300">
                  Editable workflow plans and explicit human approval checkpoints.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Your account is protected with bcrypt password hashing and Row Level Security.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to home</span>
            </Link>
            <ThemeToggle />
          </div>

          <div className="card p-8 shadow-md">
            <div className="flex items-center gap-2.5 mb-5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
                <ShieldCheck className="h-5 w-5 text-teal-400" />
              </div>
              <span className="text-lg font-bold text-navy-900 dark:text-white">SEVA AI</span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create your citizen account
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Discover eligible government schemes and save readiness reports securely.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="register-name" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  id="register-name"
                  type="text"
                  required
                  autoComplete="name"
                  className="input-field"
                  placeholder="e.g. Aarav Sharma"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="register-language" className="block text-sm font-medium text-slate-700 mb-1">
                  Preferred Language
                </label>
                <select
                  id="register-language"
                  className="input-field"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <div>
                <label htmlFor="register-password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    className="input-field pr-10"
                    placeholder="Create a strong password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Strength Bar */}
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      strength.score <= 1
                        ? 'bg-red-500'
                        : strength.score <= 3
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                    }`}
                    style={{ width: `${(strength.score / 4) * 100}%` }}
                  />
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {strength.checks.map((c) => (
                    <div
                      key={c.label}
                      className={`flex items-center gap-1 text-xs ${
                        c.ok ? 'text-teal-700 font-medium' : 'text-slate-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="register-password-confirm" className="block text-sm font-medium text-slate-700 mb-1">
                  Confirm Password
                </label>
                <input
                  id="register-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  className="input-field"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-navy-700 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

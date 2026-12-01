import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Lock,
  Compass,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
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
            Making Government Benefits Accessible to Everyone.
          </h2>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            Sign in to continue your benefit discovery sessions, inspect agent execution traces, and
            manage your private application-readiness reports.
          </p>

          <div className="mt-8 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Compass className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Official Portal Citations</p>
                <p className="text-xs text-slate-300">
                  Scheme records link to the official portals where current rules can be checked.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Private Document Vault</p>
                <p className="text-xs text-slate-300">
                  Uploaded PDFs are isolated per citizen and never shared automatically.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Transparent Decisions</p>
                <p className="text-xs text-slate-300">
                  Deterministic rule checks show exactly which conditions match or need review.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Preliminary AI-assisted guidance only. Official approval rests with government portals.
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

            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Sign in to access your benefit discovery sessions and reports.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="login-email"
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
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    className="input-field pr-10"
                    placeholder="Enter your password"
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
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New to SEVA AI?{' '}
              <Link to="/register" className="font-semibold text-navy-700 hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ShieldCheck, Menu, LogOut, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ onOpenMobileMenu, isPublic = false }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {!isPublic && onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white shadow-sm group-hover:bg-navy-800 dark:bg-indigo-600 transition-colors">
              <ShieldCheck className="h-5 w-5 text-teal-400" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-navy-900 dark:text-white">
                SEVA AI
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Citizen Benefits &amp; Readiness
              </span>
            </div>
          </Link>
        </div>

        {isPublic && (
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#why-seva" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Overview
            </a>
            <a href="#how-it-works" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#agents" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              AI Specialists
            </a>
            <a href="#trust" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Trust &amp; Privacy
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {isPublic ? (
            <>
              <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Globe className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span>EN / हिन्दी</span>
              </div>
              {user ? (
                <Link to="/dashboard" className="btn-primary py-2">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary py-2">
                    Sign in
                  </Link>
                  <Link to="/register" className="btn-primary py-2">
                    Get Started
                  </Link>
                </>
              )}
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2.5">
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {user?.fullName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-900 dark:bg-indigo-900 dark:text-indigo-200">
                  {(user?.fullName || 'C')[0].toUpperCase()}
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                <LogOut className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

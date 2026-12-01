import {
  LayoutDashboard,
  Bot,
  Activity,
  Compass,
  FileText,
  ClipboardCheck,
  UserCheck,
  X,
  ShieldAlert,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/monitor', label: 'Agent Monitor', icon: Activity },
  { to: '/schemes', label: 'Scheme Explorer', icon: Compass },
  { to: '/documents', label: 'Document Center', icon: FileText },
  { to: '/reports', label: 'Reports', icon: ClipboardCheck },
  { to: '/profile', label: 'Profile & Settings', icon: UserCheck },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const linkClasses = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-navy-900 text-white shadow-sm dark:bg-indigo-600'
        : 'text-slate-600 hover:bg-ivory-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    }`;

  const content = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-3 flex items-center justify-between lg:hidden">
          <span className="text-sm font-bold text-navy-900 dark:text-white">Navigation</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={linkClasses}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-slate-700 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-slate-300">
        <div className="flex items-center gap-1.5 font-semibold text-navy-900 dark:text-teal-300 mb-1">
          <ShieldAlert className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <span>Responsible AI Notice</span>
        </div>
        <p className="leading-relaxed">
          SEVA AI provides preliminary eligibility guidance using official portal data. Final
          approval rests strictly with government authorities.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-ivory-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white dark:bg-slate-900 shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}

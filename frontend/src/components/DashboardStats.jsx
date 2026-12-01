import { Bot, Compass, FileCheck2, ShieldAlert } from 'lucide-react';

export default function DashboardStats({ stats }) {
  const cards = [
    {
      label: 'Agent Sessions',
      value: stats.sessionsCount ?? 0,
      hint: 'Saved discovery runs',
      icon: Bot,
      color: 'bg-navy-50 text-navy-800 border-navy-100 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800',
    },
    {
      label: 'Schemes Discovered',
      value: stats.schemesDiscovered ?? 0,
      hint: 'Matched from available scheme records',
      icon: Compass,
      color: 'bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800',
    },
    {
      label: 'Reports Generated',
      value: stats.reportsCount ?? 0,
      hint: 'Application-readiness reports',
      icon: FileCheck2,
      color: 'bg-teal-50 text-teal-700 border-teal-100 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800',
    },
    {
      label: 'Pending Approvals',
      value: stats.pendingApprovals ?? 0,
      hint: 'Human-in-the-loop checkpoints',
      icon: ShieldAlert,
      color: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((item) => (
        <div key={item.label} className="card-interactive p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${item.color}`}>
              <item.icon className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{item.value}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.hint}</p>
        </div>
      ))}
    </div>
  );
}

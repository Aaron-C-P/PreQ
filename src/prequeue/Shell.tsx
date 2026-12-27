import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChartBarIcon, HomeIcon, QueueListIcon, SparklesIcon, TicketIcon, UserCircleIcon,
} from '@heroicons/react/24/outline';
import clsx from 'clsx';
import ThemeToggle from '../theme/ThemeToggle';
import { savedTickets } from './api';

function links() {
  const latest = Object.keys(savedTickets()).pop();
  return [
    { to: '/', label: 'Home', icon: HomeIcon },
    { to: '/queue', label: 'Queue', icon: QueueListIcon },
    { to: '/assistant', label: 'Assistant', icon: SparklesIcon },
    { to: '/forecast', label: 'Forecast', icon: ChartBarIcon },
    latest
      ? { to: `/queue/ticket/${latest}`, label: 'My ticket', icon: TicketIcon }
      : { to: '/login', label: 'Sign in', icon: UserCircleIcon },
  ];
}

/** Top bar on wide screens; on phones the same links sit at the thumb, along the bottom. */
export const SiteHeader: React.FC = () => (
  <>
    <header className="sticky top-0 z-20 border-b border-gray-200/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="max-w-5xl mx-auto px-4 h-16 flex justify-between items-center gap-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-fuchsia-500 text-white">Q</span>
          PreQue
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label="Main" className="hidden md:flex items-center gap-1 text-sm font-medium">
            {links().map((link) => (
              <NavLink key={link.label} to={link.to} end
                className={({ isActive }) => clsx('rounded-full px-3 py-2 transition', isActive
                  ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-500/10 dark:text-slate-300')}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/queue/staff" className="rounded-full px-3 py-2 text-sm text-gray-500 hover:bg-gray-500/10 dark:text-slate-400">Staff</Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
    <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      {links().map(({ to, label, icon: Icon }) => (
        <NavLink key={label} to={to} end
          className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium',
            isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-slate-400')}>
          <Icon className="h-6 w-6" />
          {label}
        </NavLink>
      ))}
    </nav>
  </>
);

const Shell: React.FC<{ title: string; intro?: string; wide?: boolean; children: React.ReactNode }> = ({ title, intro, wide, children }) => (
  <div className="min-h-screen pb-24 md:pb-10">
    <SiteHeader />
    <main className={clsx('mx-auto px-4 py-6 space-y-4 animate-rise', wide ? 'max-w-5xl' : 'max-w-3xl')}>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h1>
        {intro && <p className="mt-1 text-gray-600 dark:text-slate-400">{intro}</p>}
      </div>
      {children}
    </main>
  </div>
);

export const Alert: React.FC<{ message: string }> = ({ message }) =>
  message ? <p role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm dark:bg-red-950/50 dark:border-red-900 dark:text-red-300">{message}</p> : null;

export default Shell;

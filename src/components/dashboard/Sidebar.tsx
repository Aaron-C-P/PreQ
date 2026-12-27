import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  UserIcon,
  QueueListIcon,
  BellIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import clsx from 'clsx';

const navItems = [
  { path: '/dashboard', icon: HomeIcon, label: 'Dashboard' },
  { path: '/queue', icon: QueueListIcon, label: 'Join a queue' },
  { path: '/dashboard/profile', icon: UserIcon, label: 'Profile' },
  { path: '/dashboard/notifications', icon: BellIcon, label: 'Notifications' },
  { path: '/dashboard/settings', icon: Cog6ToothIcon, label: 'Settings' },
];

const Sidebar: React.FC = () => {
  const location = useLocation();

  return (
    <nav className="shrink-0 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 md:w-64 md:border-b-0 md:border-r">
      <div className="px-2 py-2 md:px-6 md:py-8">
        <div className="hidden md:flex items-center mb-8">
          <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">PreQue</span>
        </div>
        <ul className="flex justify-between md:block md:space-y-2">
          {navItems.map(({ path, icon: Icon, label }) => (
            <li key={path}>
              <Link
                to={path}
                className={clsx(
                  'flex flex-col items-center gap-1 px-2 py-2 text-[11px] rounded-lg transition-colors md:flex-row md:gap-3 md:px-4 md:py-3 md:text-base',
                  location.pathname === path
                    ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Sidebar;
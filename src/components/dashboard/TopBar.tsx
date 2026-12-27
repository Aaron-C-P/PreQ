import React from 'react';
import { BellIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../../theme/ThemeToggle';
import { Link } from 'react-router-dom';

const TopBar: React.FC = () => {
  const { user, signOut } = useAuth();

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800">
      <div className="px-4 md:px-6 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg md:text-2xl font-semibold text-gray-800 dark:text-slate-100">Welcome back</h2>
          <div className="flex items-center gap-2 md:gap-6">
            <ThemeToggle />
            <Link to="/dashboard/notifications" aria-label="Notifications" className="p-2 text-gray-400 hover:text-gray-500">
              <BellIcon className="w-6 h-6" />
            </Link>
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex flex-col">
                <span className="text-sm font-medium text-gray-700 dark:text-slate-300">{user?.email}</span>
              </div>
              <button
                onClick={signOut}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
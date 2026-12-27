import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import clsx from 'clsx';

const menuItems = [
  { path: '/admin', label: 'Overview' },
  { path: '/admin/applications', label: 'Applications' },
  { path: '/admin/queue', label: 'Queue Management' },
  { path: '/admin/users', label: 'Users' },
  { path: '/admin/reports', label: 'Reports' },
  { path: '/admin/forecast', label: 'Forecast' },
];

const AdminSidebar: React.FC = () => {
  const location = useLocation();

  return (
    <nav className="md:w-60 shrink-0 bg-gray-900 text-white p-3 md:p-6 dark:border-r dark:border-slate-800">
      <Link to="/admin" className="hidden md:block">
        <h2 className="text-2xl font-bold text-yellow-400 mb-6">PreQue</h2>
      </Link>
      <ul className="flex gap-4 overflow-x-auto whitespace-nowrap text-sm md:block md:space-y-4 md:text-base">
        {menuItems.map((item) => (
          <li key={item.path}>
            <Link
              to={item.path}
              className={clsx(
                'block hover:text-yellow-400 transition-colors',
                location.pathname === item.path
                  ? 'text-yellow-400'
                  : 'text-gray-300'
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default AdminSidebar;
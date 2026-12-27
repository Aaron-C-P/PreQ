import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../../../theme/ThemeToggle';

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 py-12 px-4 sm:px-6 lg:px-8">
      <ThemeToggle className="fixed right-4 top-4" />
      <div className="card max-w-md w-full space-y-8 p-6 sm:p-8 animate-rise">
        <div>
          <Link to="/" className="block text-center">
            <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">PreQue</span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
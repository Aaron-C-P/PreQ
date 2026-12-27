import React from 'react';
import { Link } from 'react-router-dom';

const Shell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="min-h-screen bg-gray-50">
    <header className="bg-blue-700 text-white">
      <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/queue" className="text-xl font-bold">PreQue</Link>
        <nav className="flex gap-4 text-sm text-blue-100">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/forecast" className="hover:text-white">Forecast</Link>
          <Link to="/queue/staff" className="hover:text-white">Staff</Link>
        </nav>
      </div>
    </header>
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      {children}
    </main>
  </div>
);

export const Alert: React.FC<{ message: string }> = ({ message }) =>
  message ? <p role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{message}</p> : null;

export default Shell;

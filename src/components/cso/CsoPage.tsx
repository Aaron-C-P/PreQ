import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../../theme/ThemeToggle';
import { StaffDesk } from '../../prequeue/StaffPage';
import ApplicationsPanel from '../common/ApplicationsPanel';

const TABS = ['Queue desk', 'Applications'] as const;

const CsoPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 text-left">
      <header className="bg-blue-800 text-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-xl font-bold">PreQue officer</h1>
          <div className="flex items-center gap-4 text-sm">
            <ThemeToggle />
            <span>{user?.email}</span>
            <button onClick={signOut} className="underline">Sign out</button>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <nav className="flex gap-2">
          {TABS.map((name) => (
            <button key={name} onClick={() => setTab(name)} className={name === tab ? 'btn-primary' : 'btn-secondary'}>{name}</button>
          ))}
        </nav>
        {tab === 'Queue desk' ? <StaffDesk /> : <ApplicationsPanel />}
      </main>
    </div>
  );
};

export default CsoPage;

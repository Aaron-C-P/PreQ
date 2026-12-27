import React, { useCallback, useState } from 'react';
import { api, Board, BranchSummary, usePolled } from './api';
import Shell, { Alert } from './Shell';

const loadBranches = () => api<BranchSummary[]>('/branches');
const loadHint = () => api<{ demoStaffKey: string | null }>('/hint');
const KEY = 'prequeue-staff-key';

const Desk: React.FC<{ branch: BranchSummary; staffKey: string; onSignOut: () => void }> = ({ branch, staffKey, onSignOut }) => {
  const headers = useCallback(() => ({ 'x-staff-key': staffKey }), [staffKey]);
  const load = useCallback(() => api<Board>(`/staff/${branch.id}/board`, undefined, headers()), [branch.id, headers]);
  const { data: board, error, refresh } = usePolled(load, 3000);
  const [counter, setCounter] = useState(1);
  const [serviceId, setServiceId] = useState(branch.services[0].id);
  const [priority, setPriority] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const run = async (task: () => Promise<string>) => {
    try {
      setMessage(await task());
      setActionError('');
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const callNext = () => run(async () => {
    const next = await api<{ code: string } | null>(`/staff/${branch.id}/next`, { counter }, headers());
    return next ? `Counter ${counter}: now serving ${next.code}` : 'No one who has checked in is waiting';
  });
  const addWalkIn = () => run(async () => {
    const ticket = await api<{ code: string }>(`/staff/${branch.id}/walkin`, { serviceId, priority }, headers());
    return `Walk-in ticket: ${ticket.code}`;
  });
  const finish = (id: string, outcome: 'served' | 'missed') => run(async () => {
    await api(`/staff/${id}/${outcome}`, {}, headers());
    return '';
  });
  const download = () => run(async () => {
    const response = await fetch('/api/staff/arrivals.csv', { headers: headers() });
    if (!response.ok) throw new Error('Download failed');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await response.blob());
    link.download = 'arrivals.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    return '';
  });

  const open = board?.tickets.filter((t) => ['serving', 'arrived', 'queued'].includes(t.status)) ?? [];

  return (
    <>
      <Alert message={actionError || error} />
      {board && (
        <section className="card p-4 text-center">
          <p className="text-sm text-gray-500 dark:text-slate-400">Check-in code for {board.date}. Display this inside the branch only.</p>
          <p className="text-5xl font-bold tracking-widest text-blue-700 dark:text-blue-300">{board.arrivalCode}</p>
        </section>
      )}
      <section className="card p-4 flex flex-wrap gap-3 items-center">
        <label className="text-sm">
          Counter{' '}
          <select value={counter} onChange={(e) => setCounter(Number(e.target.value))} className="border rounded-md p-2">
            {Array.from({ length: branch.counters }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <button onClick={callNext} className="btn-primary">Call next</button>
        {message && <p role="status" className="font-medium text-gray-900 dark:text-white">{message}</p>}
      </section>
      <section className="card p-4 flex flex-wrap gap-3 items-center">
        <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} aria-label="Walk-in service"
          className="border rounded-md p-2 text-sm">
          {branch.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <label className="text-sm flex gap-1 items-center">
          <input type="checkbox" checked={priority} onChange={(e) => setPriority(e.target.checked)} /> Priority
        </label>
        <button onClick={addWalkIn} className="btn-secondary">Add walk-in</button>
      </section>
      <section className="card divide-y">
        {open.length === 0 && <p className="p-4 text-gray-500 dark:text-slate-400">The line is empty.</p>}
        {open.map((t) => (
          <div key={t.id} className="p-3 flex justify-between items-center gap-3">
            <div>
              <span className="font-semibold">{t.code}</span>
              {t.priority && <span className="ml-2 text-xs bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 rounded px-2 py-0.5">Priority</span>}
              <p className="text-sm text-gray-500 dark:text-slate-400">
                {branch.services.find((s) => s.id === t.serviceId)?.name} ·{' '}
                {t.status === 'serving' ? `at counter ${t.counter}` : t.status === 'arrived' ? 'in the branch' : 'not here yet'}
              </p>
            </div>
            {t.status === 'serving' && (
              <div className="flex gap-2">
                <button onClick={() => finish(t.id, 'served')} className="btn-primary text-sm">Done</button>
                <button onClick={() => finish(t.id, 'missed')} className="btn-secondary text-sm">No show</button>
              </div>
            )}
          </div>
        ))}
      </section>
      <div className="flex justify-between text-sm">
        <button onClick={download} className="text-blue-700 dark:text-blue-300">Download arrival counts (CSV)</button>
        <button onClick={onSignOut} className="text-gray-500 dark:text-slate-400">Sign out</button>
      </div>
    </>
  );
};

export const StaffDesk: React.FC = () => {
  const { data: branches, error } = usePolled(loadBranches, 60000);
  const [staffKey, setStaffKey] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [draft, setDraft] = useState('');
  const { data: hint } = usePolled(loadHint, 3600000);
  const [branchId, setBranchId] = useState('');
  const branch = branches?.find((b) => b.id === branchId) ?? branches?.[0];

  const signIn = (key: string) => {
    sessionStorage.setItem(KEY, key);
    setStaffKey(key);
    setDraft('');
  };

  return (
    <div className="space-y-4 text-gray-900 dark:text-white">
      <Alert message={error} />
      {!staffKey ? (
        <form className="card p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); signIn(draft); }}>
          <label className="block text-sm">
            Staff key
            <input type="password" value={draft} onChange={(e) => setDraft(e.target.value)} required
              className="mt-1 block w-full border rounded-md p-2" />
          </label>
          {hint?.demoStaffKey && (
            <p className="text-sm text-gray-500 dark:text-slate-400">Public demonstration. Staff key: {hint.demoStaffKey}</p>
          )}
          <button className="btn-primary">Open desk</button>
        </form>
      ) : branch && (
        <>
          <select value={branch.id} onChange={(e) => setBranchId(e.target.value)} aria-label="Branch"
            className="w-full border rounded-md p-2">
            {branches!.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <Desk key={branch.id} branch={branch} staffKey={staffKey} onSignOut={() => signIn('')} />
        </>
      )}
    </div>
  );
};

const StaffPage: React.FC = () => (
  <Shell title="Staff desk">
    <StaffDesk />
  </Shell>
);

export default StaffPage;

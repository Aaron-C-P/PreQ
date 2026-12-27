import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDaysIcon, TicketIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import { api, BranchSummary, saveTicket, savedTickets, usePolled, waitText } from './api';
import Shell, { Alert } from './Shell';

const loadBranches = () => api<BranchSummary[]>('/branches');
type Quietest = Record<string, string>;

const dayName = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-JM', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The least busy of each branch's next five forecast days. */
function useQuietestDays(): Quietest {
  const [days, setDays] = useState<Quietest>({});
  useEffect(() => {
    fetch('/forecast.json')
      .then((r) => r.json())
      .then((data: { branches: { id: string; forecast: { date: string; expected: number }[] }[] }) => {
        const today = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
        setDays(Object.fromEntries(data.branches.map((b) => {
          const soon = b.forecast.filter((d) => d.date >= today).slice(0, 5).sort((x, y) => x.expected - y.expected);
          return [b.id, soon[0]?.date ?? ''];
        })));
      })
      .catch(() => undefined);
  }, []);
  return days;
}

const BranchCard: React.FC<{ branch: BranchSummary; quietest?: string; wanted?: string | null; onError: (message: string) => void }> = ({ branch, quietest, wanted, onError }) => {
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState(branch.services.find((s) => s.id === wanted)?.id ?? branch.services[0].id);
  const [priority, setPriority] = useState(false);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setBusy(true);
    try {
      const ticket = await api<{ id: string; token: string }>('/tickets', { branchId: branch.id, serviceId, priority });
      saveTicket(ticket.id, ticket.token);
      navigate(`/queue/ticket/${ticket.id}`);
    } catch (err) {
      onError((err as Error).message);
      setBusy(false);
    }
  };
  const short = branch.estimate.maxMinutes <= 15;

  return (
    <section className="card p-5 flex flex-col gap-3 animate-rise">
      <div className="flex justify-between items-start gap-3">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">{branch.name}</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">{branch.parish} · {branch.opens}–{branch.closes}</p>
        </div>
        <span className={clsx('shrink-0 rounded-full px-3 py-1 text-sm font-semibold', short
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300')}>
          {waitText(branch.estimate)}
        </span>
      </div>
      <p className="text-sm text-gray-600 dark:text-slate-400">
        {branch.estimate.aheadTotal} in line · queue for {dayName(branch.serviceDate)}
      </p>
      {quietest && (
        <p className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
          <CalendarDaysIcon className="h-4 w-4" /> Quietest soon: {dayName(quietest)} (sample forecast)
        </p>
      )}
      {branch.waitByHour.length > 0 && (
        <p className="text-xs text-gray-500 dark:text-slate-400">
          Typical wait by arrival time: {branch.waitByHour.map((h) => `${h.hour}:00 ${h.minutes} min`).join(' · ')}
        </p>
      )}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Service</legend>
        {branch.services.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === serviceId} onClick={() => setServiceId(s.id)}
            className={clsx('chip', s.id === serviceId && '!border-blue-600 !bg-blue-600 !text-white')}>
            {s.name}
          </button>
        ))}
      </fieldset>
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
        <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={priority} onChange={(e) => setPriority(e.target.checked)} />
        Priority (elderly, pregnant or disabled). Staff may check.
      </label>
      <button onClick={join} disabled={busy} className="btn-primary mt-auto w-full disabled:opacity-50">
        {busy ? 'Joining…' : 'Join the queue'}
      </button>
    </section>
  );
};

const JoinPage: React.FC = () => {
  const { data, error } = usePolled(loadBranches, 15000);
  const [joinError, setJoinError] = useState('');
  const [params] = useSearchParams();
  const quietest = useQuietestDays();
  const mine = Object.keys(savedTickets());
  const chosen = params.get('branch');
  const ordered = data && [...data].sort((a, b) => Number(b.id === chosen) - Number(a.id === chosen));

  return (
    <Shell wide title="Join the line before you get there"
      intro="Take a number now, then check in with the code shown inside the branch. No name or account details needed.">
      {mine.length > 0 && (
        <Link to={`/queue/ticket/${mine[mine.length - 1]}`} className="card flex items-center gap-3 p-4 font-medium text-blue-700 dark:text-blue-300">
          <TicketIcon className="h-6 w-6" /> View my latest ticket →
        </Link>
      )}
      <Alert message={joinError || error} />
      {!data && !error && (
        <div className="grid gap-4 md:grid-cols-2" aria-label="Loading branches">
          {[0, 1].map((i) => <div key={i} className="card h-56 animate-pulse bg-gray-100 dark:bg-slate-900" />)}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {ordered?.map((branch) => (
          <BranchCard key={branch.id} branch={branch} quietest={quietest[branch.id]} onError={setJoinError}
            wanted={branch.id === chosen ? params.get('service') : null} />
        ))}
      </div>
      <p className="text-xs text-gray-500 dark:text-slate-400">Demo: the branches listed are made-up samples.</p>
    </Shell>
  );
};

export default JoinPage;

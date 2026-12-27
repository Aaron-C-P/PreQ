import React, { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { Link, useParams } from 'react-router-dom';
import { api, savedTickets, Status, TicketView, usePolled, waitText } from './api';
import Shell, { Alert } from './Shell';

const NEARLY_THERE = 3;
const HEADLINES: Record<Status, string> = {
  queued: 'You are in line',
  arrived: 'You are checked in',
  serving: 'It is your turn',
  served: 'All done. Thank you.',
  missed: 'We called you, but missed you',
  cancelled: 'Ticket cancelled',
};

const STAGES = ['In line', 'Checked in', 'Your turn', 'Done'];
const STAGE: Partial<Record<Status, number>> = { queued: 0, arrived: 1, serving: 2, served: 3 };

const Progress: React.FC<{ step: number }> = ({ step }) => (
  <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
    {STAGES.map((name, i) => (
      <li key={name} aria-current={i === step ? 'step' : undefined} className="text-center">
        <span className={clsx('block h-1.5 rounded-full transition-colors', i <= step ? 'bg-blue-600' : 'bg-gray-200 dark:bg-slate-800')} />
        <span className={clsx('mt-1 block text-xs', i === step ? 'font-semibold text-blue-700 dark:text-blue-300 dark:text-blue-300' : 'text-gray-500 dark:text-slate-400')}>{name}</span>
      </li>
    ))}
  </ol>
);

/** Buzzes and shows a notification when the ticket is called, if the person asked for that. */
function useCalledAlert(status?: Status, counter?: number) {
  useEffect(() => {
    if (status !== 'serving') return;
    navigator.vibrate?.([200, 100, 200]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('It is your turn', { body: `Go to counter ${counter}` });
      } catch {
        // Some phone browsers only allow notifications from a service worker.
      }
    }
  }, [status, counter]);
}

const TicketPage: React.FC = () => {
  const { id = '' } = useParams();
  const headers = useCallback(() => ({ 'x-ticket-token': savedTickets()[id] ?? '' }), [id]);
  const load = useCallback(() => api<TicketView>(`/tickets/${id}`, undefined, headers()), [id, headers]);
  const { data: ticket, error, refresh } = usePolled(load);
  const [code, setCode] = useState('');
  const [actionError, setActionError] = useState('');
  const [permission, setPermission] = useState(() => ('Notification' in window ? Notification.permission : 'denied'));
  useCalledAlert(ticket?.status, ticket?.counter);

  const act = async (action: 'arrive' | 'cancel', body: unknown) => {
    try {
      await api(`/tickets/${id}/${action}`, body, headers());
      setActionError('');
      await refresh();
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  if (!ticket) {
    return (
      <Shell title="Your ticket">
        <Alert message={error} />
        <Link to="/queue" className="text-blue-700 dark:text-blue-300">Back to branches</Link>
      </Shell>
    );
  }

  const waiting = ticket.status === 'queued' || ticket.status === 'arrived';
  const canCheckIn = ticket.status === 'queued' || ticket.status === 'missed';

  return (
    <Shell title={HEADLINES[ticket.status]}>
      <Alert message={actionError || error} />
      {STAGE[ticket.status] !== undefined && <Progress step={STAGE[ticket.status]!} />}
      <section className="card p-6 text-center space-y-2" aria-live="polite">
        <p className="text-4xl sm:text-5xl whitespace-nowrap font-bold text-blue-700 dark:text-blue-300">{ticket.code}</p>
        <p className="text-gray-600 dark:text-slate-400">{ticket.branchName} · {ticket.serviceName} · {ticket.date}</p>
        {ticket.status === 'serving' && <p className="text-xl font-semibold">Go to counter {ticket.counter}</p>}
        {waiting && (
          <>
            <p className="text-lg text-gray-900 dark:text-white">{ticket.estimate.aheadTotal} ahead of you · {waitText(ticket.estimate)}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              An estimate, not a promise. {ticket.estimate.aheadHere} of those ahead are already at the branch.
            </p>
          </>
        )}
        {ticket.status === 'queued' && ticket.isToday && ticket.estimate.aheadTotal <= NEARLY_THERE && (
          <p className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 rounded-lg font-medium">Head to the branch now.</p>
        )}
      </section>

      {canCheckIn && (
        <form className="card p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); act('arrive', { code }); }}>
          <label className="block text-sm text-gray-700 dark:text-slate-300">
            At the branch? Enter the 4-digit code on display
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={4} required
              className="mt-1 block w-full rounded-md border border-gray-300 dark:border-slate-700 p-2 text-lg tracking-widest" />
          </label>
          <button className="btn-primary w-full">Check in</button>
        </form>
      )}
      {waiting && permission === 'default' && (
        <button onClick={() => Notification.requestPermission().then(setPermission)} className="btn-secondary w-full">
          Tell me when it is my turn (keep this page open)
        </button>
      )}
      {waiting && <button onClick={() => act('cancel', {})} className="btn-secondary w-full">Cancel my ticket</button>}
      <Link to="/queue" className="block text-center text-blue-700 dark:text-blue-300">Back to branches</Link>
    </Shell>
  );
};

export default TicketPage;

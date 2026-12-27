import React, { useCallback, useState } from 'react';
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

const TicketPage: React.FC = () => {
  const { id = '' } = useParams();
  const headers = useCallback(() => ({ 'x-ticket-token': savedTickets()[id] ?? '' }), [id]);
  const load = useCallback(() => api<TicketView>(`/tickets/${id}`, undefined, headers()), [id, headers]);
  const { data: ticket, error, refresh } = usePolled(load);
  const [code, setCode] = useState('');
  const [actionError, setActionError] = useState('');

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
        <Link to="/queue" className="text-blue-700">Back to branches</Link>
      </Shell>
    );
  }

  const waiting = ticket.status === 'queued' || ticket.status === 'arrived';
  const canCheckIn = ticket.status === 'queued' || ticket.status === 'missed';

  return (
    <Shell title={HEADLINES[ticket.status]}>
      <Alert message={actionError || error} />
      <section className="card p-6 text-center space-y-2" aria-live="polite">
        <p className="text-4xl sm:text-5xl whitespace-nowrap font-bold text-blue-700">{ticket.code}</p>
        <p className="text-gray-600">{ticket.branchName} · {ticket.serviceName} · {ticket.date}</p>
        {ticket.status === 'serving' && <p className="text-xl font-semibold">Go to counter {ticket.counter}</p>}
        {waiting && (
          <>
            <p className="text-lg text-gray-900">{ticket.estimate.aheadTotal} ahead of you · {waitText(ticket.estimate)}</p>
            <p className="text-xs text-gray-500">
              An estimate, not a promise. {ticket.estimate.aheadHere} of those ahead are already at the branch.
            </p>
          </>
        )}
        {ticket.status === 'queued' && ticket.isToday && ticket.estimate.aheadTotal <= NEARLY_THERE && (
          <p className="p-2 bg-amber-50 text-amber-800 rounded-lg font-medium">Head to the branch now.</p>
        )}
      </section>

      {canCheckIn && (
        <form className="card p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); act('arrive', { code }); }}>
          <label className="block text-sm text-gray-700">
            At the branch? Enter the 4-digit code on display
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={4} required
              className="mt-1 block w-full rounded-md border border-gray-300 p-2 text-lg tracking-widest" />
          </label>
          <button className="btn-primary w-full">Check in</button>
        </form>
      )}
      {waiting && <button onClick={() => act('cancel', {})} className="btn-secondary w-full">Cancel my ticket</button>}
      <Link to="/queue" className="block text-center text-blue-700">Back to branches</Link>
    </Shell>
  );
};

export default TicketPage;

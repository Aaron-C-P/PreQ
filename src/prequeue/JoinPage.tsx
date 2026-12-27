import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, BranchSummary, saveTicket, savedTickets, usePolled, waitText } from './api';
import Shell, { Alert } from './Shell';

const loadBranches = () => api<BranchSummary[]>('/branches');

const BranchCard: React.FC<{ branch: BranchSummary; onError: (message: string) => void }> = ({ branch, onError }) => {
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState(branch.services[0].id);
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

  return (
    <section className="card p-4 space-y-3">
      <div className="flex justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900">{branch.name}</h2>
          <p className="text-sm text-gray-500">
            {branch.parish} · {branch.opens}–{branch.closes} · queue for {branch.serviceDate}
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-blue-700">{waitText(branch.estimate)}</p>
          <p className="text-xs text-gray-500">{branch.estimate.aheadTotal} in line</p>
        </div>
      </div>

      {branch.waitByHour.length > 0 && (
        <p className="text-xs text-gray-600">
          Typical wait by arrival time: {branch.waitByHour.map((h) => `${h.hour}:00 ${h.minutes} min`).join(' · ')}
        </p>
      )}

      <label className="block text-sm text-gray-700">
        Service
        <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-gray-300 p-2">
          {branch.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={priority} onChange={(e) => setPriority(e.target.checked)} />
        Priority (elderly, pregnant or disabled). Staff may check.
      </label>
      <button onClick={join} disabled={busy} className="btn-primary w-full disabled:opacity-50">
        Join the queue
      </button>
    </section>
  );
};

const JoinPage: React.FC = () => {
  const { data, error } = usePolled(loadBranches, 15000);
  const [joinError, setJoinError] = useState('');
  const mine = Object.keys(savedTickets());

  return (
    <Shell title="Join the line before you get there">
      <p className="text-gray-600">
        Take a number now, then check in with the code shown inside the branch when you arrive.
        We do not ask for your name or account details.
      </p>
      <p className="text-xs text-amber-700">Demo: the branches listed are made-up samples.</p>
      {mine.length > 0 && (
        <Link to={`/queue/ticket/${mine[mine.length - 1]}`} className="block card p-3 text-blue-700 font-medium">
          View my latest ticket →
        </Link>
      )}
      <Alert message={joinError || error} />
      {data?.map((branch) => <BranchCard key={branch.id} branch={branch} onError={setJoinError} />)}
    </Shell>
  );
};

export default JoinPage;

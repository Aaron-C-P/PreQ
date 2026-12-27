import React, { useCallback, useEffect, useState } from 'react';
import { applicationService } from '../../services/application.service';
import { TaxApplication } from '../../types/application';
import { taxServices } from '../../types/services';
import { downloadCsv } from '../../utils/csv';
import StatusBadge from './StatusBadge';

const STATUSES: TaxApplication['status'][] = ['pending', 'under_review', 'approved', 'rejected'];

/** Application review, shared by admins and officers. Only admins can delete. */
const ApplicationsPanel: React.FC<{ canDelete?: boolean }> = ({ canDelete = false }) => {
  const [applications, setApplications] = useState<TaxApplication[]>([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setApplications(await applicationService.getAllApplications());
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (task: () => Promise<void>) => {
    try {
      await task();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const shown = applications.filter((a) => filter === 'all' || a.status === filter);
  const serviceName = (id: string) => taxServices.find((s) => s.id === id)?.name ?? id;
  const exportCsv = () => downloadCsv('applications.csv', [
    ['submitted', 'applicant', 'service', 'tax_year', 'status'],
    ...shown.map((a) => [a.createdAt, a.personalInfo.fullName, serviceName(a.serviceId), a.taxInfo.taxYear, a.status]),
  ]);

  return (
    <div className="space-y-4 text-gray-900 dark:text-white">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold">Applications</h2>
        <div className="flex gap-3">
          <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}
            className="rounded-md border border-gray-300 dark:border-slate-700 p-2 bg-white dark:bg-slate-900">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button onClick={exportCsv} disabled={!shown.length} className="btn-primary disabled:opacity-50">Export CSV</button>
        </div>
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow divide-y">
        {shown.length === 0 && <p className="p-6 text-gray-500 dark:text-slate-400 text-center">No applications found</p>}
        {shown.map((a) => (
          <div key={a.id} className="p-4 flex flex-wrap justify-between items-center gap-3">
            <div>
              <p className="font-medium">{a.personalInfo.fullName}</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                {serviceName(a.serviceId)} · {a.taxInfo.taxYear} · {new Date(a.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <StatusBadge status={a.status} />
              {a.status === 'pending' && (
                <button onClick={() => run(() => applicationService.setStatus(a, 'under_review'))} className="text-blue-600 dark:text-blue-400">Review</button>
              )}
              {a.status === 'under_review' && (
                <>
                  <button onClick={() => run(() => applicationService.setStatus(a, 'approved'))} className="text-green-700 dark:text-green-300">Approve</button>
                  <button onClick={() => run(() => applicationService.setStatus(a, 'rejected'))} className="text-red-600">Reject</button>
                </>
              )}
              {canDelete && (
                <button className="text-red-600" onClick={() => {
                  if (window.confirm(`Delete ${a.personalInfo.fullName}'s application? This cannot be undone.`)) {
                    run(() => applicationService.remove(a.id!));
                  }
                }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ApplicationsPanel;

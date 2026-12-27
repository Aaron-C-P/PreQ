import React from 'react';
import { useAdminData } from '../../../hooks/useAdminData';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { taxServices } from '../../../types/services';
import { downloadCsv } from '../../../utils/csv';

const AdminReports: React.FC = () => {
  const { data, error } = useAdminData();
  if (error) return <p className="text-red-600">Error loading reports: {error}</p>;
  if (!data) return <LoadingSpinner />;

  const rows = taxServices.map((service) => {
    const mine = data.applications.filter((a) => a.serviceId === service.id);
    const count = (status: string) => mine.filter((a) => a.status === status).length;
    return [service.name, mine.length, count('pending') + count('under_review'), count('approved'), count('rejected')];
  });
  const header = ['Service', 'Total', 'Open', 'Approved', 'Rejected'];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Applications by service</h2>
        <button onClick={() => downloadCsv('report.csv', [header, ...rows])} className="btn-primary">Export CSV</button>
      </div>
      <table className="w-full bg-white dark:bg-slate-900 rounded-lg shadow text-left text-sm">
        <thead className="bg-gray-50 dark:bg-slate-950"><tr>{header.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t">{row.map((cell, i) => <td key={i} className="p-3">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-gray-500 dark:text-slate-400">Queue arrival counts can be downloaded from Queue Management.</p>
    </div>
  );
};

export default AdminReports;

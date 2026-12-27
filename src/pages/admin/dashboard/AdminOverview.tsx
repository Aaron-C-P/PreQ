import React from 'react';
import { useAdminData } from '../../../hooks/useAdminData';
import ApplicationsChart from '../../../modules/admin/components/dashboard/ApplicationsChart';
import UserActivityChart from '../../../modules/admin/components/dashboard/UserActivityChart';
import LoadingSpinner from '../../../components/common/LoadingSpinner';

const AdminOverview: React.FC = () => {
  const { data, error } = useAdminData();
  if (error) return <p className="text-red-600">Error loading admin dashboard: {error}</p>;
  if (!data) return <LoadingSpinner />;

  const open = data.applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length;
  const stats = [
    ['Open applications', open],
    ['Registered users', data.userCount],
    ['People in line', data.inLine ?? 'Queue server offline'],
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-white dark:bg-slate-900 rounded-lg shadow p-5">
            <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
            <p className="text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Application status</h3>
          <ApplicationsChart applications={data.applications} />
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Applications in the last 7 days</h3>
          <UserActivityChart applications={data.applications} />
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;

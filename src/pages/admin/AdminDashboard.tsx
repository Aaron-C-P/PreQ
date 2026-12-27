import React from 'react';
import { Navigate, Routes, Route } from 'react-router-dom';
import AdminLayout from '../../components/admin/layout/AdminLayout';
import AdminOverview from './dashboard/AdminOverview';
import AdminApplications from './applications/AdminApplications';
import AdminQueue from './queue/AdminQueue';
import AdminUsers from './users/AdminUsers';
import AdminReports from './reports/AdminReports';
import ForecastView from '../../forecast/ForecastView';

const AdminDashboard: React.FC = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="applications" element={<AdminApplications />} />
        <Route path="queue" element={<AdminQueue />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="forecast" element={<ForecastView />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export default AdminDashboard;
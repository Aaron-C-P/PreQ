import React from 'react';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => (
  <div className="flex flex-col md:flex-row min-h-screen md:h-screen bg-gray-100 dark:bg-slate-800">
    <AdminSidebar />
    <div className="flex-1 flex flex-col min-w-0 md:overflow-hidden">
      <AdminHeader />
      <main className="flex-1 md:overflow-y-auto p-4 md:p-6">{children}</main>
    </div>
  </div>
);

export default AdminLayout;

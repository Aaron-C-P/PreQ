import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Footer from './Footer';

const DashboardLayout: React.FC = () => {
  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen bg-gray-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 md:overflow-hidden">
        <TopBar />
        <main className="flex-1 md:overflow-y-auto bg-gray-50 dark:bg-slate-950 p-4 md:p-6">
          <div className="container mx-auto">
            <Outlet />
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default DashboardLayout;
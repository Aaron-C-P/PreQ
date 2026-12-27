import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import AuthPage from './components/Auth/AuthPage';
import AuthLayout from './components/Auth/layout/AuthLayout';
import LoginForm from './components/Auth/forms/LoginForm';
import { AuthProvider } from './context/AuthContext';
import DashboardLayout from './components/dashboard/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import ApplicationForm from './pages/ApplicationForm';
import AdminDashboard from './pages/admin/AdminDashboard';
import CsoPage from './components/cso/CsoPage';
import AuthGuard from './components/Auth/AuthGuard';
import AuthRedirect from './components/Auth/AuthRedirect';
import NotificationsPage from './pages/NotificationsPage';
import JoinPage from './prequeue/JoinPage';
import TicketPage from './prequeue/TicketPage';
import StaffPage from './prequeue/StaffPage';
import AssistantPage from './assistant/AssistantPage';
import ForecastPage from './forecast/ForecastPage';

const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/queue" element={<JoinPage />} />
        <Route path="/queue/ticket/:id" element={<TicketPage />} />
        <Route path="/queue/staff" element={<StaffPage />} />
        <Route path="/forecast" element={<ForecastPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <AuthRedirect>
              <AuthPage isSignup={false} />
            </AuthRedirect>
          }
        />
        <Route
          path="/admin/login"
          element={
            <AuthRedirect>
              <AuthLayout><LoginForm title="Admin sign in" /></AuthLayout>
            </AuthRedirect>
          }
        />
        <Route
          path="/cso/login"
          element={
            <AuthRedirect>
              <AuthLayout><LoginForm title="Officer sign in" /></AuthLayout>
            </AuthRedirect>
          }
        />
        <Route
          path="/signup"
          element={
            <AuthRedirect>
              <AuthPage isSignup={true} />
            </AuthRedirect>
          }
        />

        {/* Protected user routes */}
        <Route
          path="/dashboard"
          element={
            <AuthGuard>
              <DashboardLayout />
            </AuthGuard>
          }
        >
          <Route index element={<DashboardHome />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="apply" element={<ApplicationForm />} />
        </Route>

        {/* Protected admin routes */}
        <Route
          path="/admin/*"
          element={
            <AuthGuard allow={['admin']}>
              <AdminDashboard />
            </AuthGuard>
          }
        />

        {/* Protected CSO routes */}
        <Route
          path="/cso/*"
          element={
            <AuthGuard allow={['cso', 'admin']}>
              <CsoPage />
            </AuthGuard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </AuthProvider>
    </Router>
  );
};

export default App;
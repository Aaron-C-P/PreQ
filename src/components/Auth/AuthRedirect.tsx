import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { homeFor } from '../../services/auth.service';
import LoadingSpinner from '../common/LoadingSpinner';

const AuthRedirect: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, role } = useAuth();
  if (loading) return <LoadingSpinner />;
  return user ? <Navigate to={homeFor(role)} replace /> : <>{children}</>;
};

export default AuthRedirect;

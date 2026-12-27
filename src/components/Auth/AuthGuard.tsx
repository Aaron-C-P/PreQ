import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { homeFor, Role } from '../../services/auth.service';
import LoadingSpinner from '../common/LoadingSpinner';

interface AuthGuardProps { children: React.ReactNode; allow?: Role[] }

/** Screen access only. The data itself is protected by the Firestore rules. */
const AuthGuard: React.FC<AuthGuardProps> = ({ children, allow }) => {
  const { user, loading, role } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (allow && !allow.includes(role)) return <Navigate to={homeFor(role)} replace />;
  return <>{children}</>;
};

export default AuthGuard;

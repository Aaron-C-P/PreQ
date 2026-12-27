import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase/firebase';
import { authService, Role } from '../services/auth.service';
import { AuthContext, AuthState } from './authState';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({ user: null, role: 'user', loading: true });

  useEffect(() => onAuthStateChanged(auth, async (user: User | null) => {
    if (!user) {
      setState({ user: null, role: 'user', loading: false });
      return;
    }
    setState((previous) => ({ ...previous, loading: true }));
    let role: Role = 'user';
    try {
      role = await authService.getRole(user.uid);
    } catch (error) {
      console.error('Could not read the account role', error);
    }
    setState({ user, role, loading: false });
  }), []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

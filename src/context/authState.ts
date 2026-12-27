import { createContext } from 'react';
import type { User } from 'firebase/auth';
import type { Role } from '../services/auth.service';

export interface AuthState { user: User | null; role: Role; loading: boolean }
export const AuthContext = createContext<AuthState>({ user: null, role: 'user', loading: true });

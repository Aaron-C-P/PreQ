import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/authState';
import { authService } from '../services/auth.service';

export const useAuth = () => {
  const state = useContext(AuthContext);
  const navigate = useNavigate();
  const signOut = async () => {
    await authService.logout();
    navigate('/login');
  };
  return { ...state, signOut };
};

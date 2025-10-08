import { useDispatch, useSelector } from 'react-redux';
import { setUser, setError, setLoading, logout } from '../modules/auth/authSlice';
import api from '../api';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, isAuthenticated, loading, error, initialized } = useSelector((state: any) => state.auth);

  const login = async (credentials: any) => {
    dispatch(setLoading(true));
    try {
      const response = await api.post('/auth/signin', credentials);
      const { user, accessToken } = response.data;
      if (accessToken) localStorage.setItem('accessToken', accessToken);
      dispatch(setUser(user));
      return true;
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'An error occurred';
      dispatch(setError(message));
      return false;
    }
  };

  const signOut = () => {
    localStorage.removeItem('accessToken');
    dispatch(logout());
  };

  return {
    user,
    isAuthenticated,
    loading,
    error,
    initialized,
    login,
    signOut,
  };
};

export default useAuth;

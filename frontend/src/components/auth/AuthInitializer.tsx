import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { setUser, setLoading, setInitialized } from '../../modules/auth/authSlice';

export default function AuthInitializer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const token = localStorage.getItem('accessToken');
    if (!token) {
      dispatch(setInitialized());
      return;
    }

    dispatch(setLoading(true));

    (async () => {
      try {
        const res = await api.get('/auth/me');
        const user = res.data?.user;
        if (mounted && user) {
          dispatch(setUser({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            profileImage: user.profileImage,
            roles: user.roles,
          }));

          // If the user is an Employee, redirect to Projects dashboard directly
          const roles = Array.isArray(user.roles) ? user.roles.map((r: string) => r.toLowerCase()) : [];
          if (roles.includes('employee')) {
            // Only redirect if the user is on a public entry route to avoid loops
            const pathname = window.location.pathname || '/';
            if (pathname === '/' || pathname === '/login') {
              navigate('/dashboard', { replace: true });
            }
          }
        }
      } catch (e) {
        // token invalid or request failed — remove token
        localStorage.removeItem('accessToken');
      } finally {
        if (mounted) {
          dispatch(setLoading(false));
          dispatch(setInitialized());
        }
      }
    })();

    return () => { mounted = false; };
  }, [dispatch]);

  return null;
}

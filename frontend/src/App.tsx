import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { type ReactElement } from 'react';
import KanbanBoard from './components/layout/KanbanBoard';
import Dashboard from './components/layout/Dashboard';
import ProjectScreen from './components/project/ProjectScreen';
import SprintScreen from './components/sprint/SprintScreen';
import ManageUsers from './components/admin/ManageUsers';
import ManageTeam from './components/admin/ManageTeam';
import { store } from './store';
import LoginForm from './modules/auth/components/LoginForm';
import SignUpForm from './modules/auth/components/SignUpForm';
import ForgotPassword from './modules/auth/components/ForgotPassword';
import useAuth from './hooks/useAuth';
import AuthInitializer from './components/auth/AuthInitializer';
import ResetPassword from './components/auth/ResetPassword';


function RequireAuth({ children, allowedRoles }: { children: ReactElement, allowedRoles?: string[] }) {
  const { isAuthenticated, loading, user, initialized } = useAuth();
  const location = useLocation();

  if (!initialized || loading) return <div>Loading...</div>;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (
    allowedRoles &&
    (!user || !Array.isArray(user.roles) || !allowedRoles.some(role => user.roles.includes(role)))
  ) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function RedirectIfAuth({ children }: { children: ReactElement }) {
  const { isAuthenticated, loading, initialized } = useAuth();

  if (!initialized || loading) return <div>Loading...</div>;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function IndexRedirect() {
  const { isAuthenticated, loading, initialized } = useAuth();

  if (!initialized || loading) return <div>Loading...</div>;
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <Provider store={store}>
      <Router>
  <AuthInitializer />
        <div className="min-h-screen bg-background">
          <Routes>
            {/* Public routes (blocked if logged in) */}
            <Route path="/login" element={<RedirectIfAuth><LoginForm /></RedirectIfAuth>} />
            <Route path="/forgot-password" element={<RedirectIfAuth><ForgotPassword /></RedirectIfAuth>} />
            
            {/* Signup routes - not wrapped in RedirectIfAuth since they have their own token validation */}
            <Route path="/signup" element={<SignUpForm />} />

            {/* Protected routes with role checks */}
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/dashboard/:projectName" element={<RequireAuth allowedRoles={['admin','manager','scrum_master','employee']}><ProjectScreen /></RequireAuth>} />
            <Route path="/dashboard/:projectName/:sprintName" element={<RequireAuth allowedRoles={['admin','manager','scrum_master','employee']}><SprintScreen /></RequireAuth>} />
            <Route path="/admin/manageusers" element={<RequireAuth allowedRoles={['admin','manager']}><ManageUsers /></RequireAuth>} />
            <Route path="/admin/manageteam" element={<RequireAuth allowedRoles={['admin','manager']}><ManageTeam /></RequireAuth>} />
            <Route path="/kanban" element={<RequireAuth allowedRoles={['admin','manager','scrum_master','employee']}><KanbanBoard /></RequireAuth>} />
             <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/dashboard/*" element={null} />
            <Route path="/" element={<IndexRedirect />} />
            <Route path="*" element={null} />
          </Routes>
        </div>
      </Router>
    </Provider>
  );
}

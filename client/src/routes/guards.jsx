import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PageSpinner } from '../components/ui/index.jsx';

const STAFF_ROLES = ['support', 'manager', 'admin', 'superadmin'];

export function RequireAuth() {
  const { status } = useSelector((s) => s.auth);
  const location = useLocation();

  if (status === 'loading' || status === 'idle') return <PageSpinner label="Checking your session…" />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <Outlet />;
}

export function RequireStaff() {
  const { status, user } = useSelector((s) => s.auth);
  const location = useLocation();

  if (status === 'loading' || status === 'idle') return <PageSpinner label="Checking your session…" />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (!STAFF_ROLES.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

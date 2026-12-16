import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageLoader } from './LoadingSkeleton';

export function RequireAuthRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader label="Verifying your session…" />;
  }

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/sign-in?redirect=${redirect}`} replace />;
  }

  return <Outlet />;
}

export function RequireRoleRoute({ role }: { role: UserRole }) {
  const { user, loading } = useAuth();
  const toast = useToast();
  const location = useLocation();

  const wrongRole = Boolean(!loading && user && user.role !== role);

  useEffect(() => {
    if (wrongRole) {
      toast.error(
        role === 'admin'
          ? 'Administrator access is required for that area.'
          : 'Administrators cannot open the customer dashboard.'
      );
    }
  }, [wrongRole, role, toast]);

  if (loading) {
    return <PageLoader label="Verifying access…" />;
  }

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/sign-in?redirect=${redirect}`} replace />;
  }

  if (user.role !== role) {
    const target = user.role === 'admin' ? '/dashboard/admin' : '/dashboard/customer';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}

export function DashboardIndexRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader label="Loading dashboard…" />;
  if (!user) return <Navigate to="/sign-in?redirect=%2Fdashboard" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/dashboard/admin' : '/dashboard/customer'}
      replace
    />
  );
}

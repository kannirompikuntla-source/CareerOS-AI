import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Icon } from '../components/icons';

/**
 * Gates the application behind student sign-in when the auth backend is
 * reachable. Without a backend (static hosting, tests) the app stays usable.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { enabled, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950" role="status" aria-label="Checking sign-in status">
        <span className="flex items-center gap-2 text-sm text-zinc-300">
          <Icon name="refresh" size={16} className="animate-spin" />
          Checking your session…
        </span>
      </div>
    );
  }

  if (!enabled) return <>{children}</>;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user.registered && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (user.registered && location.pathname === '/onboarding') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

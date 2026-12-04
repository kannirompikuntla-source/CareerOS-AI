import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, type Role } from './AuthContext';
import { Icon } from '../components/icons';
import { buttonClass } from '../components/ui';

/**
 * Role-based route guard. Without an auth backend the route renders normally
 * so the local-first experience keeps working.
 */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { enabled, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950" role="status" aria-label="Checking permissions">
        <Icon name="refresh" size={18} className="animate-spin text-brand-300" />
      </div>
    );
  }

  if (!enabled) return <>{children}</>;

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4">
        <div className="panel max-w-md p-6 text-center">
          <h1 className="text-lg font-semibold text-white">Sign in required</h1>
          <p className="mt-2 text-sm text-zinc-300">This area is only available to signed-in accounts.</p>
          <Link to="/login" className={buttonClass('primary', 'md', 'mt-4')}>
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!roles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4">
        <div className="panel max-w-md p-6 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-300">
            <Icon name="lock" size={20} />
          </span>
          <h1 className="mt-3 text-lg font-semibold text-white">Access restricted</h1>
          <p className="mt-2 text-sm text-zinc-300">
            Your account role is <strong className="text-zinc-100">{user.role}</strong>. This page requires{' '}
            {roles.join(' or ')} access. Ask an administrator to update your role.
          </p>
          <Link to="/" className={buttonClass('secondary', 'md', 'mt-4')}>
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

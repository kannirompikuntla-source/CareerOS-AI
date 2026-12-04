import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { GoogleButton } from '../auth/GoogleButton';
import { Icon } from '../components/icons';
import { buttonClass, focusRing } from '../components/ui';
import { cn } from '../lib/cn';

type Mode = 'signin' | 'signup';

const pillars = ['Discover', 'Roadmap', 'Learn', 'Build', 'Opportunities', 'Identity', 'Jobs', 'AI Agent'];

export function Login() {
  const { enabled, loading, user, config, error, loginWithGoogle, startManusLogin, clearError } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [pending, setPending] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const requested = params.get('mode');
    if (requested === 'signup') setMode('signup');
    if (params.get('error')) clearError();
  }, [params, clearError]);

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

  if (user) {
    return <Navigate to={user.registered ? '/' : '/onboarding'} replace />;
  }

  const onGoogle = async (credential: string) => {
    setPending(true);
    try {
      const next = await loginWithGoogle(credential);
      navigate(next.registered ? '/' : '/onboarding', { replace: true });
    } catch {
      /* error is surfaced from context */
    } finally {
      setPending(false);
    }
  };

  const isSignup = mode === 'signup';
  const googleLabel = isSignup ? 'signup_with' : 'continue_with';
  const oauthError = params.get('error');

  return (
    <div className="grid min-h-screen bg-ink-950 lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] p-10 lg:flex" aria-label="About CareerOS">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-40" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-glow to-brand-500 text-ink-950">
              <Icon name="compass" size={18} />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-white">CareerOS</span>
            <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400">
              student edition
            </span>
          </div>
          <h1 className="mt-16 max-w-md text-[38px] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            Career confusion, compiled into clarity.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-300">
            One account connects all eight building blocks — discovery, roadmaps, verified learning, proof-of-work,
            opportunities, identity, jobs and your AI career agent.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2" aria-label="Eight career pillars">
            {pillars.map((pillar) => (
              <li key={pillar} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11.5px] text-zinc-300">
                {pillar}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex items-center gap-3 text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Icon name="shield-check" size={13} className="text-brand-300" /> Checksum-verified state
          </span>
          <span aria-hidden="true">·</span>
          <span>Privacy mode built in</span>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8" aria-label="Student account access">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-glow to-brand-500 text-ink-950">
              <Icon name="compass" size={18} />
            </span>
            <span className="text-[15px] font-semibold text-white">CareerOS</span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-ink-900/80 p-6 shadow-2xl backdrop-blur sm:p-7">
            <div className="mb-5 flex rounded-full border border-white/10 bg-ink-950/60 p-1" role="tablist" aria-label="Sign in or create an account">
              {(['signin', 'signup'] as Mode[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={mode === option}
                  aria-controls="auth-panel"
                  onClick={() => {
                    setMode(option);
                    clearError();
                  }}
                  className={cn(
                    'h-9 flex-1 rounded-full text-[12.5px] font-medium transition-colors',
                    mode === option ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-200',
                    focusRing,
                  )}
                >
                  {option === 'signin' ? 'Sign in' : 'Sign up'}
                </button>
              ))}
            </div>

            <div id="auth-panel" role="tabpanel" aria-live="polite">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-white">
                {isSignup ? 'Create your student account' : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-300">
                {isSignup
                  ? 'Sign up with Google in one tap, then add your university and target role.'
                  : 'Sign in with Google or your Manus account to pick up where you left off.'}
              </p>

              {oauthError ? (
                <p role="alert" className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
                  Sign-in could not be completed. Please try again.
                </p>
              ) : null}
              {error ? (
                <p role="alert" className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
                  {error}
                </p>
              ) : null}

              <div className={cn('mt-6', pending && 'pointer-events-none opacity-60')} aria-busy={pending}>
                <GoogleButton
                  clientId={config?.googleClientId ?? null}
                  onCredential={onGoogle}
                  disabled={pending}
                  label={googleLabel}
                />
              </div>

              <div className="my-5 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-white/10" />
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-400">or</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                onClick={startManusLogin}
                disabled={!config?.manusEnabled}
                className={cn(buttonClass('secondary', 'lg', 'w-full'), 'disabled:cursor-not-allowed')}
              >
                <Icon name="user" size={16} />
                {isSignup ? 'Sign up with Manus account' : 'Continue with Manus account'}
              </button>

              {!config?.googleEnabled ? (
                <p className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-amber-100">
                  Google sign-in is ready but needs a Google OAuth Client ID before the button activates. Manus account
                  login works right now.
                </p>
              ) : null}
            </div>
          </div>

          <p className="mt-5 text-center text-[11.5px] leading-relaxed text-zinc-400">
            {isSignup
              ? 'Already have an account? '
              : 'New to CareerOS? '}
            <button
              type="button"
              onClick={() => setMode(isSignup ? 'signin' : 'signup')}
              className={cn('font-medium text-brand-300 underline-offset-2 hover:underline', focusRing, 'rounded')}
            >
              {isSignup ? 'Sign in instead' : 'Create a student account'}
            </button>
          </p>
          {!enabled ? (
            <p className="mt-3 text-center text-[11px] text-zinc-400">
              Authentication server unavailable — CareerOS still works locally.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}

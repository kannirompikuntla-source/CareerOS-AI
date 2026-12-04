import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Icon } from '../components/icons';
import { buttonClass, focusRing } from '../components/ui';
import { ROLES } from '../data/roles';
import { cn } from '../lib/cn';

const inputClass =
  'w-full rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2.5 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-brand-500/60 focus:outline-none';

export function Onboarding() {
  const { user, loading, register, logout, error, clearError } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [university, setUniversity] = useState(user?.university ?? '');
  const [degree, setDegree] = useState(user?.degree ?? '');
  const [gradYear, setGradYear] = useState(user?.gradYear ? String(user.gradYear) : '');
  const [targetRole, setTargetRole] = useState(user?.targetRole ?? '');
  const [pending, setPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950" role="status" aria-label="Loading registration">
        <Icon name="refresh" size={18} className="animate-spin text-brand-300" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.registered) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    clearError();
    setLocalError(null);
    if (name.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (university.trim().length < 2) {
      setLocalError('Please enter your university or college.');
      return;
    }
    setPending(true);
    try {
      await register({
        name: name.trim(),
        university: university.trim(),
        degree: degree.trim(),
        gradYear: gradYear ? Number(gradYear) : null,
        targetRole: targetRole || null,
      });
      navigate('/', { replace: true });
    } catch {
      /* error is surfaced from context */
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-10">
      <div className="w-full max-w-[520px]">
        <div className="mb-6 flex items-center gap-2.5">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-glow to-brand-500 text-ink-950">
            <Icon name="compass" size={18} />
          </span>
          <span className="text-[15px] font-semibold text-white">CareerOS</span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400">
            step 2 of 2
          </span>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-ink-900/80 p-6 shadow-2xl sm:p-8">
          <p className="label-mono">Student registration</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-white">Tell us about your studies</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-300">
            Signed in as <span className="text-zinc-100">{user.email ?? user.name}</span> via {user.provider === 'google' ? 'Google' : 'Manus'}. This
            creates your student profile and calibrates your roadmap.
          </p>

          {(localError || error) && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
              {localError ?? error}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4" aria-label="Student registration form">
            <div>
              <label htmlFor="reg-name" className="mb-1 block text-[11.5px] text-zinc-300">
                Full name
              </label>
              <input id="reg-name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} autoComplete="name" required />
            </div>

            <div>
              <label htmlFor="reg-university" className="mb-1 block text-[11.5px] text-zinc-300">
                University or college
              </label>
              <input
                id="reg-university"
                value={university}
                onChange={(event) => setUniversity(event.target.value)}
                className={inputClass}
                placeholder="e.g. JNTU Hyderabad"
                autoComplete="organization"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-degree" className="mb-1 block text-[11.5px] text-zinc-300">
                  Degree / branch
                </label>
                <input
                  id="reg-degree"
                  value={degree}
                  onChange={(event) => setDegree(event.target.value)}
                  className={inputClass}
                  placeholder="B.Tech CSE"
                />
              </div>
              <div>
                <label htmlFor="reg-grad-year" className="mb-1 block text-[11.5px] text-zinc-300">
                  Graduation year
                </label>
                <input
                  id="reg-grad-year"
                  type="number"
                  min={2000}
                  max={2100}
                  inputMode="numeric"
                  value={gradYear}
                  onChange={(event) => setGradYear(event.target.value)}
                  className={inputClass}
                  placeholder="2027"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-role" className="mb-1 block text-[11.5px] text-zinc-300">
                Target career path
              </label>
              <select id="reg-role" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} className={inputClass}>
                <option value="">Not sure yet — explore with me</option>
                {ROLES.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={pending} className={cn(buttonClass('primary', 'lg', 'w-full'), 'mt-2')} aria-busy={pending}>
              {pending ? 'Creating your account…' : 'Complete registration'}
              <Icon name="arrow-right" size={16} />
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              void logout().then(() => navigate('/login', { replace: true }));
            }}
            className={cn('mt-4 w-full text-center text-[11.5px] text-zinc-400 hover:text-zinc-200', focusRing, 'rounded')}
          >
            Use a different account
          </button>
        </div>
      </div>
    </div>
  );
}

import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useCareer } from '../store/CareerStore';
import { cn } from '../lib/cn';
import { Icon } from './icons';
import { PILLARS } from './nav';
import { ProgressBar } from './ui';

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <div
      className="relative flex items-center justify-center rounded-[10px] bg-gradient-to-br from-brand-400 to-brand-600 shadow-[0_0_24px_-6px_rgba(61,220,151,0.7)]"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" aria-hidden="true">
        <path d="M6 19V5h6.6c3.3 0 5.4 1.8 5.4 4.6 0 2-1 3.4-2.7 4.1L19.6 19h-3.4l-3.4-4.6H9.1V19H6z" fill="#05130C" />
        <circle cx="18.4" cy="6" r="2.1" fill="#05130C" />
      </svg>
    </div>
  );
}

export function Sidebar({ mobileOpen, onNavigate }: { mobileOpen: boolean; onNavigate: () => void }) {
  const { pillars, readiness, state } = useCareer();
  const { enabled, user } = useAuth();
  const role = user?.role ?? 'student';
  const scoreFor = (id: string) => pillars.find((pillar) => pillar.id === id)?.score ?? 0;
  const done = state.completedLessons.length + state.completedMilestones.length + state.projects.length;

  return (
    <>
      {mobileOpen ? (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden" onClick={onNavigate} aria-hidden="true" />
      ) : null}
      <aside
        aria-label="CareerOS navigation"
        className={cn(
          'no-print fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col border-r border-white/[0.07] bg-ink-900/95 backdrop-blur-xl transition-transform duration-300 md:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.07] px-5">
          <BrandMark />
          <div className="leading-tight">
            <p className="text-[15px] font-semibold tracking-tight text-white">
              Career<span className="text-brand-400">OS</span>
            </p>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-zinc-500">Career operating system</p>
          </div>
        </div>

        <div className="px-3 pt-4">
          <NavLink
            to="/"
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors',
                isActive ? 'bg-white/[0.07] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200',
              )
            }
          >
            <Icon name="activity" size={16} />
            <span className="flex-1">Overview</span>
            <span className="font-mono text-[10px] text-zinc-500">{done} actions</span>
          </NavLink>
        </div>

        <p className="label-mono px-5 pb-2 pt-5">8 building blocks</p>
        <nav aria-label="Primary Navigation" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {PILLARS.map((item) => {
            const score = scoreFor(item.id);
            return (
              <NavLink
                key={item.id}
                to={item.to}
                onClick={onNavigate}
                aria-label={item.label}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors',
                    isActive ? 'bg-white/[0.07] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-brand-400" />
                    ) : null}
                    <Icon name={item.icon} size={16} className={isActive ? 'text-brand-300' : 'text-zinc-500 group-hover:text-zinc-300'} />
                    <span className="flex-1 truncate">{item.label}</span>
                    <span aria-hidden="true" className="font-mono text-[10px] tabular-nums text-zinc-500 group-hover:text-zinc-300">
                      {score > 0 ? `${score}%` : '—'}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
          {enabled && (role === 'mentor' || role === 'admin') ? (
            <NavLink
              to="/mentor"
              onClick={onNavigate}
              aria-label="Mentor console"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors',
                  isActive ? 'bg-white/[0.07] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200',
                )
              }
            >
              <Icon name="users" size={16} />
              <span className="flex-1">Mentor Console</span>
              <span className="rounded bg-violet-glow/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[#d5d0ff]">
                {role}
              </span>
            </NavLink>
          ) : null}
          {enabled && role === 'admin' ? (
            <NavLink
              to="/admin"
              onClick={onNavigate}
              aria-label="Administration"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors',
                  isActive ? 'bg-white/[0.07] text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200',
                )
              }
            >
              <Icon name="shield" size={16} />
              <span className="flex-1">Administration</span>
              <span className="rounded bg-amber-glow/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-amber-glow">
                admin
              </span>
            </NavLink>
          ) : null}
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          <div className="rounded-xl border border-white/[0.07] bg-gradient-to-br from-brand-500/[0.08] to-transparent p-3.5">
            <div className="flex items-center justify-between">
              <p className="label-mono">Readiness</p>
              <p className="font-mono text-sm font-semibold text-white tabular-nums">{readiness.overall}%</p>
            </div>
            <ProgressBar value={readiness.overall} className="mt-2" />
            <p className="mt-2 text-[11px] text-zinc-500">
              {state.targetRoleId ? readiness.band : 'Pick a target role to begin'}
            </p>
          </div>
          <p className="mt-3 px-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
            Build with AI · Google for Developers
          </p>
        </div>
      </aside>
    </>
  );
}

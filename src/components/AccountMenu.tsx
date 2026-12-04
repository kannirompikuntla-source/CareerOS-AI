import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { cn } from '../lib/cn';
import { focusRing } from './ui';
import { Icon } from './icons';

export function AccountMenu() {
  const { enabled, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!enabled || !user) return null;

  const initials = (user.name || user.email || 'S')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const signOut = async () => {
    await logout();
    setOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-2.5 transition-colors hover:border-white/20 hover:bg-white/[0.08]',
          focusRing,
        )}
        aria-label={`Account menu for ${user.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/20 font-mono text-[10px] font-semibold text-brand-200">
            {initials}
          </span>
        )}
        <span className="hidden max-w-[110px] truncate text-[12px] font-medium text-zinc-200 sm:block">
          {user.name.split(' ')[0]}
        </span>
        <Icon name="chevron-right" size={12} className="hidden rotate-90 text-zinc-400 sm:block" />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+8px)] z-30 w-64 rounded-xl border border-white/10 bg-ink-900 p-2 shadow-2xl"
        >
          <div className="border-b border-white/[0.06] px-2.5 py-2">
            <p className="truncate text-[12.5px] font-medium text-white">{user.name}</p>
            <p className="truncate text-[11px] text-zinc-400">{user.email ?? 'No email on file'}</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-400">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-400" />
              {user.provider === 'google' ? 'Google account' : 'Manus account'}
              {user.university ? ` · ${user.university}` : ''}
            </p>
          </div>
          <Link
            to="/identity"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn('mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-zinc-200 hover:bg-white/[0.06]', focusRing)}
          >
            <Icon name="user" size={14} />
            Student profile
          </Link>
          <Link
            to="/onboarding"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn('flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-zinc-200 hover:bg-white/[0.06]', focusRing)}
          >
            <Icon name="book" size={14} />
            Registration details
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              void signOut();
            }}
            className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] text-rose-200 hover:bg-rose-500/10', focusRing)}
          >
            <Icon name="x" size={14} />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

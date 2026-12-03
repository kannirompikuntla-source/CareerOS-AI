import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/cn';
import { Icon } from './icons';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary:
    'bg-brand-500 text-ink-950 hover:bg-brand-400 shadow-[0_0_0_1px_rgba(61,220,151,0.25),0_8px_24px_-12px_rgba(61,220,151,0.6)]',
  secondary: 'bg-white/[0.06] text-zinc-100 border border-white/10 hover:bg-white/[0.11] hover:border-white/20',
  ghost: 'text-zinc-300 hover:text-white hover:bg-white/[0.06]',
  danger: 'bg-rose-500/10 text-rose-200 border border-rose-500/30 hover:bg-rose-500/20',
  outline: 'border border-brand-500/40 text-brand-200 hover:bg-brand-500/10',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-[13px] gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

/** Shared focus treatment: every interactive element gets a visible ring. */
export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950';

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', className?: string): string =>
  cn(
    'inline-flex items-center justify-center font-medium transition-all duration-150 select-none disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap',
    focusRing,
    variants[variant],
    sizes[size],
    className,
  );

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: string;
  iconRight?: string;
}

export function Button({ variant = 'primary', size = 'md', icon, iconRight, className, children, ...rest }: ButtonProps) {
  return (
    <button className={buttonClass(variant, size, className)} {...rest}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 14 : 16} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 14 : 16} /> : null}
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: Variant;
  size?: Size;
  icon?: string;
  iconRight?: string;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({ to, variant = 'primary', size = 'md', icon, iconRight, className, children }: ButtonLinkProps) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 14 : 16} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 14 : 16} /> : null}
    </Link>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('panel p-5', className)}>{children}</div>;
}

type Tone = 'brand' | 'neutral' | 'violet' | 'amber' | 'rose' | 'blue';

const pillTones: Record<Tone, string> = {
  brand: 'bg-brand-500/10 text-brand-200 border-brand-500/25',
  neutral: 'bg-white/[0.05] text-zinc-300 border-white/10',
  violet: 'bg-violet-glow/10 text-[#d5d0ff] border-violet-glow/25',
  amber: 'bg-amber-glow/10 text-amber-glow border-amber-glow/25',
  rose: 'bg-rose-500/10 text-rose-200 border-rose-500/25',
  blue: 'bg-sky-500/10 text-sky-200 border-sky-500/25',
};

export function Pill({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em]',
        pillTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = 'brand',
  className,
  height = 'h-1.5',
  label = 'Progress',
}: {
  value: number;
  tone?: 'brand' | 'violet' | 'amber' | 'rose' | 'white';
  className?: string;
  height?: string;
  label?: string;
}) {
  const tones = {
    brand: 'bg-brand-500',
    violet: 'bg-violet-glow',
    amber: 'bg-amber-glow',
    rose: 'bg-rose-400',
    white: 'bg-white',
  } as const;
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('w-full overflow-hidden rounded-full bg-white/[0.07]', height, className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tones[tone])}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function ScoreRing({
  value,
  size = 112,
  stroke = 8,
  label,
  sublabel,
  tone = '#3DDC97',
  ariaLabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
  tone?: string;
  ariaLabel?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.max(0, Math.min(100, value));
  const offset = circumference - (safe / 100) * circumference;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? `Score ${safe} out of 100${sublabel ? `, ${sublabel}` : ''}`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true" focusable="false">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="font-mono text-xl font-semibold text-white tabular-nums" style={{ fontSize: size / 4 }}>
          {label ?? `${safe}%`}
        </span>
        {sublabel ? <span className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-zinc-400">{sublabel}</span> : null}
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow ? <p className="label-mono mb-2">{eyebrow}</p> : null}
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white">{title}</h1>
        {description ? <p className="mt-2 text-sm leading-relaxed text-zinc-300">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: string;
  tone?: Tone;
}) {
  return (
    <div className="panel panel-hover p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="label-mono">{label}</p>
        {icon ? (
          <span className={cn('rounded-md border p-1.5', pillTones[tone])}>
            <Icon name={icon} size={13} />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-[11.5px] leading-snug text-zinc-400">{hint}</p> : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors',
          focusRing,
          checked ? 'border-brand-500/50 bg-brand-500/80' : 'border-white/15 bg-white/10',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </button>
      <div>
        <label htmlFor={id} className="block cursor-pointer text-[13px] font-medium text-zinc-100">
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 block text-[11.5px] leading-snug text-zinc-400">{description}</p>
        ) : null}
      </div>
    </div>
  );
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 'max-w-3xl',
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  width?: string;
  footer?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = dialogRef.current;
    const focusables = () =>
      node ? Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    focusables()[0]?.focus();

    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} role="presentation" aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-ink-900 shadow-2xl sm:rounded-2xl',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-6 py-4">
          <div>
            <h2 id={titleId} className="text-[15px] font-semibold text-white">
              {title}
            </h2>
            {subtitle ? <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p> : null}
          </div>
          <button
            onClick={onClose}
            className={cn('rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white', focusRing)}
            aria-label="Close dialog"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? <div className="border-t border-white/[0.07] px-6 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

export function EmptyState({ icon = 'sparkles', title, description, action }: { icon?: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-brand-200">
        <Icon name={icon} size={20} />
      </span>
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-zinc-400">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
      {children}
    </kbd>
  );
}

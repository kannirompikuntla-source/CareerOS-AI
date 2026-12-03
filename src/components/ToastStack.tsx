import { useEffect } from 'react';
import { useCareer } from '../store/CareerStore';
import { cn } from '../lib/cn';
import { Icon } from './icons';
import type { Toast } from '../types';

const toneStyles: Record<Toast['tone'], { border: string; icon: string; badge: string }> = {
  success: { border: 'border-l-brand-400', icon: 'text-brand-300', badge: 'text-brand-300 bg-brand-500/10' },
  info: { border: 'border-l-sky-400', icon: 'text-sky-300', badge: 'text-sky-300 bg-sky-500/10' },
  security: { border: 'border-l-rose-400', icon: 'text-rose-300', badge: 'text-rose-300 bg-rose-500/10' },
  warn: { border: 'border-l-amber-400', icon: 'text-amber-300', badge: 'text-amber-300 bg-amber-500/10' },
};

const toneIcon: Record<Toast['tone'], string> = {
  success: 'check',
  info: 'sparkles',
  security: 'shield',
  warn: 'alert',
};

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 6500);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const styles = toneStyles[toast.tone];
  return (
    <div
      role="status"
      className={cn(
        'animate-toast-in pointer-events-auto w-[340px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 border-l-2 bg-ink-800/95 p-3.5 shadow-2xl backdrop-blur',
        styles.border,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon name={toneIcon[toast.tone]} size={16} className={cn('mt-0.5 shrink-0', styles.icon)} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[12.5px] font-semibold text-white">{toast.title}</p>
            <span className={cn('rounded px-1.5 py-px font-mono text-[9px] uppercase tracking-[0.1em]', styles.badge)}>
              {toast.module}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-snug text-zinc-400">{toast.message}</p>
        </div>
        <button
          onClick={() => onDismiss(toast.id)}
          className="rounded p-0.5 text-zinc-500 hover:text-white"
          aria-label="Dismiss notification"
        >
          <Icon name="x" size={14} />
        </button>
      </div>
    </div>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useCareer();
  return (
    <div className="no-print pointer-events-none fixed bottom-24 right-4 z-[60] flex flex-col gap-2 md:right-6" role="region" aria-label="Notifications" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}

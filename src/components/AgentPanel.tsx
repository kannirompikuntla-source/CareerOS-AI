import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { cn } from '../lib/cn';
import { focusRing } from './ui';
import { AgentChat } from './AgentChat';
import { Icon } from './icons';

export function AgentPanel() {
  const { agentOpen, setAgentOpen } = useCareer();
  const location = useLocation();
  const drawerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Keep off-screen drawer content out of the tab order and a11y tree.
  useEffect(() => {
    if (drawerRef.current) drawerRef.current.inert = !agentOpen;
  }, [agentOpen]);

  // Restore focus to the trigger once the drawer has closed.
  useEffect(() => {
    if (agentOpen) {
      wasOpen.current = true;
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [agentOpen]);

  // Escape closes the drawer; opening moves focus in.
  useEffect(() => {
    if (!agentOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setAgentOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [agentOpen, setAgentOpen]);

  if (location.pathname === '/agent') return null;

  const close = () => {
    setAgentOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      {!agentOpen ? (
        <button
          ref={triggerRef}
          onClick={() => setAgentOpen(true)}
          className={cn(
            'no-print group fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full border border-brand-500/30 bg-ink-800/90 py-2 pl-2 pr-4 shadow-2xl backdrop-blur transition-all hover:border-brand-400/60 hover:bg-ink-700',
            focusRing,
          )}
          aria-label="Open the AI Career Agent"
          aria-expanded={agentOpen}
          aria-haspopup="dialog"
          aria-controls="agent-drawer"
        >
          <span aria-hidden="true" className="animate-pulse-ring flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-glow to-brand-500 text-ink-950">
            <Icon name="bot" size={16} />
          </span>
          <span className="text-left">
            <span className="block text-[12px] font-semibold leading-tight text-white">Ask Career Agent</span>
            <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400">context-aware · live</span>
          </span>
        </button>
      ) : null}

      <div
        className={cn(
          'no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] transition-opacity duration-200',
          agentOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        id="agent-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-drawer-title"
        className={cn(
          'no-print fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-white/[0.08] bg-ink-900 shadow-2xl transition-transform duration-300 sm:w-[430px]',
          agentOpen ? 'translate-x-0' : 'translate-x-full',
        )}
        aria-hidden={!agentOpen}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.07] px-4">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-glow to-brand-500 text-ink-950">
            <Icon name="bot" size={17} />
          </span>
          <div className="leading-tight">
            <p id="agent-drawer-title" className="text-[13.5px] font-semibold text-white">
              Career Agent
            </p>
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-zinc-400">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-400" />
              reading live telemetry
            </p>
          </div>
          <button
            ref={closeRef}
            onClick={close}
            className={cn('ml-auto rounded-lg p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-white', focusRing)}
            aria-label="Close agent panel"
          >
            <Icon name="x" size={17} />
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <AgentChat compact />
        </div>
      </aside>
    </>
  );
}

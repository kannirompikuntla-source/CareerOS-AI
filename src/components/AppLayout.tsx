import { Suspense, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { AgentPanel } from './AgentPanel';
import { Sidebar } from './Sidebar';
import { ToastStack } from './ToastStack';
import { TopBar } from './TopBar';
import { TrustCenterModal } from './TrustCenterModal';

function RouteFallback() {
  return (
    <div className="animate-pulse space-y-4" role="status" aria-live="polite" aria-label="Loading page">
      <div className="h-7 w-64 rounded-lg bg-white/[0.06]" />
      <div className="h-4 w-96 max-w-full rounded bg-white/[0.04]" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((cell) => (
          <div key={cell} className="h-24 rounded-xl2 bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-64 rounded-xl2 bg-white/[0.03]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { setAgentOpen, agentOpen } = useCareer();

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setAgentOpen(!agentOpen);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [agentOpen, setAgentOpen]);

  return (
    <div className="min-h-screen bg-ink-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-950 focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>
      <Sidebar mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      <div className="flex min-h-screen flex-col md:pl-[258px]">
        <TopBar onMenu={() => setMobileOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 focus:outline-none md:px-8 md:py-8">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="no-print mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 pb-24 pt-4 text-[10.5px] text-zinc-400 md:px-8 md:pb-8">
          <span className="font-mono uppercase tracking-[0.12em]">CareerOS · transform career confusion into career clarity</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400/80" aria-hidden="true" />
            localStorage-backed · checksum-verified · XSS sanitised · WCAG 2.1 AA
          </span>
        </footer>
      </div>
      <ToastStack />
      <AgentPanel />
      <TrustCenterModal />
    </div>
  );
}

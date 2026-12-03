import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { AgentPanel } from './AgentPanel';
import { Sidebar } from './Sidebar';
import { ToastStack } from './ToastStack';
import { TopBar } from './TopBar';
import { TrustCenterModal } from './TrustCenterModal';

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
      <Sidebar mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      <div className="flex min-h-screen flex-col md:pl-[258px]">
        <TopBar onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
        <footer className="no-print mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 pb-24 pt-4 text-[10.5px] text-zinc-600 md:px-8 md:pb-8">
          <span className="font-mono uppercase tracking-[0.12em]">CareerOS · transform career confusion into career clarity</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400/80" />
            localStorage-backed · checksum-verified · XSS sanitised
          </span>
        </footer>
      </div>
      <ToastStack />
      <AgentPanel />
      <TrustCenterModal />
    </div>
  );
}

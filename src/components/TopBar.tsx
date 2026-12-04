import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { getRole } from '../data/roles';
import { TOTAL_TESTS } from '../lib/testReport';
import { cn } from '../lib/cn';
import { PAGE_TITLES } from './nav';
import { Icon } from './icons';
import { Button, Modal, Pill, buttonClass } from './ui';
import { AccountMenu } from './AccountMenu';

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { state, readiness, trustOpen, setAgentOpen, setTrustOpen } = useCareer();
  const location = useLocation();
  const role = getRole(state.targetRoleId);
  const [resetOpen, setResetOpen] = useState(false);
  const { resetState } = useCareer();
  const title = PAGE_TITLES[location.pathname] ?? 'CareerOS';

  return (
    <header aria-label="Application header" className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-white/[0.07] bg-ink-950/85 px-4 backdrop-blur-xl md:px-7">
      <button
        onClick={onMenu}
        className="rounded-lg p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-white md:hidden"
        aria-label="Open navigation"
      >
        <Icon name="menu" size={18} />
      </button>

      <div className="flex min-w-0 items-center gap-2 text-[13px]">
        <Link to="/" aria-label="CareerOS home" className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 hover:text-zinc-200 sm:block">
          CareerOS
        </Link>
        <span className="hidden text-zinc-500 sm:block">/</span>
        <span className="truncate font-medium text-zinc-200">{title}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div aria-label={`Readiness ${readiness.overall} percent, ${role ? role.shortName : 'no target role'}`} className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3 lg:flex">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500/15 font-mono text-[10px] font-semibold text-brand-300">
            {readiness.overall}
          </span>
          <span className="text-[11.5px] text-zinc-400">
            {role ? role.shortName : 'No target role'}
            <span className="ml-1.5 font-mono text-[10px] text-zinc-400">{readiness.band}</span>
          </span>
        </div>

        <button
          onClick={() => setTrustOpen(true)}
          className={cn(
            'group flex items-center gap-2 rounded-full border border-brand-500/25 bg-brand-500/[0.06] py-1.5 pl-2.5 pr-3 transition-colors hover:border-brand-400/50 hover:bg-brand-500/10',
          )}
          aria-label="Open System Health and Security diagnostics"
          aria-haspopup="dialog"
          aria-expanded={trustOpen}
        >
          <span aria-hidden="true" className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-400" />
          </span>
          <span className="text-[11.5px] font-medium text-brand-200">System Health &amp; Security</span>
          <span className="hidden rounded bg-brand-500/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-300 sm:inline">
            {TOTAL_TESTS}/{TOTAL_TESTS}
          </span>
        </button>

        <Button
          variant="secondary"
          size="sm"
          icon="bot"
          onClick={() => setAgentOpen(true)}
          className="hidden sm:inline-flex"
        >
          Ask Agent
        </Button>

        <AccountMenu />

        <button
          onClick={() => setResetOpen(true)}
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
          aria-label="Reset workspace"
          title="Reset workspace"
        >
          <Icon name="rotate-ccw" size={16} />
        </button>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset this workspace?"
        subtitle="Local progress lives in this browser only."
        width="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <button className={buttonClass('secondary', 'sm')} onClick={() => setResetOpen(false)}>
              Keep my progress
            </button>
            <button
              className={buttonClass('danger', 'sm')}
              onClick={() => {
                resetState();
                setResetOpen(false);
              }}
            >
              Reset everything
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-[13px] text-zinc-400">
          <p>
            This clears verified skills, completed lessons and milestones, shipped projects and applications from{' '}
            <code className="font-mono text-zinc-300">localStorage</code>, then issues a fresh integrity checksum.
          </p>
          <div className="flex flex-wrap gap-2">
            <Pill tone="neutral">lessons {state.completedLessons.length}</Pill>
            <Pill tone="neutral">milestones {state.completedMilestones.length}</Pill>
            <Pill tone="neutral">projects {state.projects.length}</Pill>
            <Pill tone="neutral">applications {state.applications.length}</Pill>
          </div>
        </div>
      </Modal>
    </header>
  );
}

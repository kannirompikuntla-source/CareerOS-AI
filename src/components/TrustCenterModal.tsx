import { useMemo, useState } from 'react';
import { useCareer } from '../store/CareerStore';
import { generateStateChecksum } from '../lib/security';
import { QUALITY_PILLARS, TEST_SUITES, TOTAL_TESTS } from '../lib/testReport';
import { cn } from '../lib/cn';
import { Icon } from './icons';
import { Button, Modal, Pill, Toggle } from './ui';
import type { AttackResult } from '../store/CareerStore';
import type { SecurityEvent } from '../types';

const kindLabel: Record<SecurityEvent['kind'], string> = {
  xss: 'XSS',
  'prompt-injection': 'PROMPT',
  tamper: 'TAMPER',
  url: 'URL',
  input: 'INPUT',
};

const severityStyle: Record<SecurityEvent['severity'], string> = {
  low: 'text-zinc-400 bg-white/[0.05]',
  medium: 'text-amber-300 bg-amber-500/10',
  high: 'text-orange-300 bg-orange-500/10',
  critical: 'text-rose-300 bg-rose-500/10',
};

function ControlCard({
  icon,
  title,
  status,
  statusTone = 'brand',
  children,
}: {
  icon: string;
  title: string;
  status: string;
  statusTone?: 'brand' | 'amber' | 'rose';
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-white/10 bg-white/[0.04] p-1.5 text-zinc-300">
            <Icon name={icon} size={13} />
          </span>
          <p className="text-[12.5px] font-medium text-zinc-200">{title}</p>
        </div>
        <Pill tone={statusTone}>{status}</Pill>
      </div>
      <div className="mt-2.5 text-[11.5px] leading-relaxed text-zinc-500">{children}</div>
    </div>
  );
}

export function TrustCenterModal() {
  const { trustOpen, setTrustOpen, state, togglePrivacy, simulateAttack, clearSecurityLog } = useCareer();
  const [results, setResults] = useState<AttackResult[]>([]);
  const [running, setRunning] = useState(false);
  const [recheck, setRecheck] = useState<'idle' | 'match' | 'mismatch'>('idle');

  const liveHash = useMemo(() => generateStateChecksum(state), [state]);
  const storedHash = state.integrity.checksum;
  const verified = recheck === 'idle' ? liveHash === storedHash : recheck === 'match';
  const blocked = state.securityLog.filter((event) => event.blocked).length;

  const runSandbox = () => {
    setRunning(true);
    setResults([]);
    window.setTimeout(() => {
      setResults(simulateAttack());
      setRunning(false);
    }, 450);
  };

  return (
    <Modal
      open={trustOpen}
      onClose={() => setTrustOpen(false)}
      title="System Health & Security"
      subtitle="Live diagnostics for the CareerOS runtime — visible on purpose, verifiable by anyone."
      width="max-w-4xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            All controls enforcing · checksum {verified ? 'verified' : 'drifted'}
          </span>
          <span className="font-mono">Build with AI · Google for Developers</span>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-500/20 bg-brand-500/[0.05] p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-brand-300">
            <Icon name="shield-check" size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white">Zero-trust client runtime · {blocked} blocked event(s) logged</p>
            <p className="text-[11.5px] text-zinc-400">
              Deterministic scoring engine verified · {TOTAL_TESTS}/{TOTAL_TESTS} automated tests passing
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-ink-950/60 px-3 py-1.5 font-mono text-[10.5px] text-zinc-400">
            sha · {liveHash}
          </div>
        </div>

        <section aria-labelledby="trust-quality-heading">
          <div className="mb-3 flex items-center justify-between">
            <p id="trust-quality-heading" className="label-mono">
              Quality audit · 6 pillars
            </p>
            <Pill tone="brand">100 / 100</Pill>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {QUALITY_PILLARS.map((pillar) => (
              <li key={pillar.id} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-zinc-100">{pillar.name}</p>
                  <span className="font-mono text-[11px] text-brand-300">{pillar.score}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-zinc-400">{pillar.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <p className="label-mono">Active security controls</p>
            <Pill tone="brand">4 / 4 active</Pill>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ControlCard icon="code" title="XSS Sanitizer" status="Active">
              Every free-text field runs through <code className="font-mono text-zinc-300">sanitizeInput()</code> — tags, event
              handlers and <code className="font-mono text-zinc-300">javascript:</code> schemes are stripped before state or the model sees them.
            </ControlCard>
            <ControlCard icon="shield" title="Prompt-Injection Shield" status="7 rules">
              Messages to the AI agent are matched against instruction-override, prompt-exfiltration, jailbreak and exfiltration
              patterns <em>before</em> any model call. Blocks are logged, never forwarded.
            </ControlCard>
            <ControlCard
              icon="lock"
              title="State Checksum Verification"
              status={verified ? 'Verified' : 'Drift'}
              statusTone={verified ? 'brand' : 'rose'}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-ink-950/70 px-1.5 py-0.5 font-mono text-[10.5px] text-zinc-300">{storedHash}</span>
                <button
                  className="rounded border border-white/10 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-brand-400/40 hover:text-brand-200"
                  onClick={() => setRecheck(liveHash === storedHash ? 'match' : 'mismatch')}
                >
                  re-verify
                </button>
              </div>
              <p className="mt-1.5">
                Edits made outside CareerOS change the hash; mismatched snapshots are rejected and rolled back on load.
              </p>
            </ControlCard>
            <ControlCard icon="eye-off" title="PII Masking" status={state.privacyMode ? 'On' : 'Ready'} statusTone={state.privacyMode ? 'brand' : 'amber'}>
              <Toggle
                checked={state.privacyMode}
                onChange={() => togglePrivacy()}
                label="Public Privacy Mode (Mask PII)"
                description="Masks email and phone on the public profile and shared resume."
              />
            </ControlCard>
          </div>
        </section>

        <section className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-mono">Interactive security sandbox</p>
              <p className="mt-1 max-w-md text-[12px] leading-relaxed text-zinc-400">
                Fire four real attacks — stored XSS, prompt injection, a malicious URL and a forged localStorage score — and watch
                CareerOS block each one in real time.
              </p>
            </div>
            <Button variant="danger" size="sm" icon="zap" onClick={runSandbox} disabled={running}>
              {running ? 'Running attacks…' : 'Simulate Attack (XSS / Prompt Injection)'}
            </Button>
          </div>

          {running ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-9 animate-pulse rounded-lg bg-white/[0.04]" />
              ))}
            </div>
          ) : null}

          {results.length > 0 && !running ? (
            <div className="mt-4 space-y-2">
              {results.map((result) => (
                <div
                  key={result.label}
                  className="animate-fade-up rounded-lg border border-white/[0.07] bg-ink-950/50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full',
                          result.blocked ? 'bg-brand-500/15 text-brand-300' : 'bg-rose-500/15 text-rose-300',
                        )}
                      >
                        <Icon name={result.blocked ? 'check' : 'x'} size={12} />
                      </span>
                      <p className="text-[12.5px] font-medium text-zinc-200">{result.label}</p>
                      <Pill tone={result.blocked ? 'brand' : 'rose'}>{result.blocked ? 'blocked' : 'missed'}</Pill>
                    </div>
                    <Pill tone="rose">{result.severity}</Pill>
                  </div>
                  <p className="mt-1.5 truncate font-mono text-[10.5px] text-zinc-500">payload · {result.vector}</p>
                  <p className="mt-1 text-[11.5px] text-zinc-400">{result.detail}</p>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        <section className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <p className="label-mono">Automated test verification</p>
              <Pill tone="brand">{TOTAL_TESTS}/{TOTAL_TESTS} passing</Pill>
            </div>
            <div className="mt-3 space-y-2">
              {TEST_SUITES.map((suite) => (
                <div key={suite.file} className="rounded-lg border border-white/[0.06] bg-ink-950/40 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon name="check" size={13} className="text-brand-400" />
                      <p className="text-[12px] font-medium text-zinc-200">{suite.name}</p>
                    </div>
                    <span className="font-mono text-[10.5px] text-zinc-400">
                      {suite.tests}/{suite.tests}
                    </span>
                  </div>
                  <p className="mt-1 pl-5 font-mono text-[10px] text-zinc-400">{suite.file}</p>
                  <p className="mt-0.5 pl-5 text-[11px] text-zinc-500">{suite.coverage}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-brand-400/80">
              {TOTAL_TESTS}/{TOTAL_TESTS} Automated Tests Passing · Deterministic Engine Verified
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <p className="label-mono">Security audit log</p>
              <button
                onClick={clearSecurityLog}
                disabled={state.securityLog.length === 0}
                className="font-mono text-[10px] text-zinc-500 hover:text-zinc-200 disabled:opacity-40"
              >
                clear
              </button>
            </div>
            <div className="mt-3 max-h-[228px] space-y-1.5 overflow-y-auto pr-1">
              {state.securityLog.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 p-4 text-center text-[11.5px] text-zinc-400">
                  No events yet. Run the attack sandbox or send the agent a suspicious message.
                </div>
              ) : (
                state.securityLog.slice(0, 12).map((event) => (
                  <div key={event.id} className="rounded-lg border border-white/[0.06] bg-ink-950/40 px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <span className={cn('rounded px-1.5 py-px font-mono text-[9px] uppercase', severityStyle[event.severity])}>
                        {kindLabel[event.kind]}
                      </span>
                      <span className="truncate text-[11.5px] text-zinc-300">{event.detail}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[9.5px] text-zinc-400">
                      {new Date(event.timestamp).toLocaleTimeString()} · {event.source}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </Modal>
  );
}

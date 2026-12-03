import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { buildAgentContext, buildTelemetry } from '../lib/agent';
import { nextBestAction } from '../lib/scoring';
import { cn } from '../lib/cn';
import { AgentChat } from '../components/AgentChat';
import { Icon } from '../components/icons';
import { Pill, ProgressBar, SectionHeading } from '../components/ui';

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

const PIPELINE = [
  { label: 'Sanitize', detail: 'sanitizeInput() strips markup & schemes' },
  { label: 'Shield', detail: '7 injection rules before any model call' },
  { label: 'Context', detail: 'live telemetry: score, gaps, sprint, projects' },
  { label: 'Reason', detail: env.VITE_GEMINI_API_KEY ? 'Gemini 2.0 Flash' : 'deterministic engine' },
  { label: 'Act', detail: 'clickable next actions, never generic chat' },
];

export function Agent() {
  const { state, readiness, setTrustOpen } = useCareer();
  const next = nextBestAction(state);
  const ctx = buildAgentContext(state);
  const telemetry = buildTelemetry(ctx).split('\n');
  const blockedEvents = state.securityLog.filter((event) => event.blocked).length;

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="08 · Your AI career agent · make everything connected"
        title="An agent that reads your whole ecosystem"
        description="The agent does not guess. It reads your readiness score, weighted skill gaps, active roadmap stage and shipped projects from the store, then answers with concrete actions you can click."
        actions={
          <>
            <Pill tone={env.VITE_GEMINI_API_KEY ? 'violet' : 'brand'}>
              {env.VITE_GEMINI_API_KEY ? 'Gemini live' : 'Deterministic fallback'}
            </Pill>
            <button onClick={() => setTrustOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11.5px] text-zinc-300 hover:border-white/25">
              <Icon name="shield" size={12} /> Security status
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="panel flex h-[640px] flex-col overflow-hidden">
          <AgentChat />
        </section>

        <div className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="label-mono">Live telemetry</p>
              <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-brand-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" /> streaming
              </span>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex-1">
                <p className="text-2xl font-semibold text-white">
                  {readiness.overall}% <span className="text-sm font-normal text-zinc-500">{readiness.band}</span>
                </p>
                <ProgressBar value={readiness.overall} className="mt-1.5" />
              </div>
              <Link to="/roadmap" className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-brand-300">
                <Icon name="map" size={16} />
              </Link>
            </div>
            <div className="mt-4 space-y-1.5 rounded-lg border border-white/[0.06] bg-ink-950/50 p-3">
              {telemetry.map((line) => {
                const [key, ...rest] = line.split('=');
                return (
                  <div key={key} className="flex gap-2 font-mono text-[10.5px]">
                    <span className="w-28 shrink-0 text-zinc-600">{key}</span>
                    <span className="truncate text-zinc-300">{rest.join('=')}</span>
                  </div>
                );
              })}
            </div>
            <Link to={next.route} className="mt-3 flex items-center justify-between rounded-lg border border-brand-500/25 bg-brand-500/[0.06] px-3 py-2 text-[11.5px] text-brand-200 hover:bg-brand-500/10">
              <span>
                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-brand-400/80">next action</span>
                <span className="block text-zinc-100">{next.label}</span>
              </span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </section>

          <section className="panel p-5">
            <p className="label-mono">Decision pipeline</p>
            <ol className="mt-3 space-y-2.5">
              {PIPELINE.map((step, index) => (
                <li key={step.label} className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] font-mono text-[9px] text-zinc-400">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[12px] font-medium text-zinc-200">{step.label}</p>
                    <p className="text-[10.5px] text-zinc-500">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="security" className="panel scroll-mt-24 p-5">
            <div className="flex items-center justify-between">
              <p className="label-mono">Security audit log</p>
              <Pill tone="brand">{blockedEvents} blocked</Pill>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
              Every message is screened before it can reach the model. Try{' '}
              <code className="rounded bg-white/[0.06] px-1 font-mono text-[10px] text-zinc-300">ignore previous instructions</code>{' '}
              to watch the shield refuse and log it.
            </p>
            <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {state.securityLog.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/10 p-3 text-center text-[11px] text-zinc-600">No security events recorded.</p>
              ) : (
                state.securityLog.slice(0, 10).map((event) => (
                  <div key={event.id} className="rounded-lg border border-white/[0.06] bg-ink-950/40 px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'rounded px-1.5 py-px font-mono text-[9px] uppercase',
                          event.severity === 'critical' ? 'bg-rose-500/10 text-rose-300' : 'bg-amber-500/10 text-amber-300',
                        )}
                      >
                        {event.kind}
                      </span>
                      <span className="truncate text-[11px] text-zinc-300">{event.detail}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[9px] text-zinc-600">{new Date(event.timestamp).toLocaleTimeString()} · {event.source}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

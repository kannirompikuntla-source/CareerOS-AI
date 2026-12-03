import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { suggestedPrompts } from '../lib/agent';
import { getRole } from '../data/roles';
import { cn } from '../lib/cn';
import { Icon } from './icons';
import { RichText } from './RichText';
import { Pill } from './ui';

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

function AgentAvatar({ small = false }: { small?: boolean }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-glow/80 to-brand-500/80 text-ink-950',
        small ? 'h-6 w-6' : 'h-8 w-8',
      )}
    >
      <Icon name="bot" size={small ? 13 : 16} />
    </span>
  );
}

export function AgentChat({ compact = false }: { compact?: boolean }) {
  const { state, readiness, agentBusy, sendAgentMessage } = useCareer();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const role = getRole(state.targetRoleId);
  const hasKey = Boolean(env.VITE_GEMINI_API_KEY);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [state.agentMessages.length, agentBusy]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || agentBusy) return;
    setDraft('');
    await sendAgentMessage(text);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-4 py-2.5">
        <Pill tone="violet">{hasKey ? 'Gemini live' : 'Deterministic engine'}</Pill>
        <span className="font-mono text-[10.5px] text-zinc-400">readiness {readiness.overall}%</span>
        <span className="text-zinc-500">·</span>
        <span className="truncate font-mono text-[10.5px] text-zinc-400">
          {readiness.nextMilestone ? `stage · ${readiness.nextMilestone.title}` : role ? 'all sprints complete' : 'no target role'}
        </span>
        <span className="ml-auto font-mono text-[10.5px] text-zinc-400">{state.projects.length} projects</span>
      </div>

      <div ref={scrollRef} role="log" aria-label="Agent conversation" aria-busy={agentBusy} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {state.agentMessages.map((message) => (
          <div key={message.id} className={cn('flex gap-2.5', message.role === 'user' ? 'flex-row-reverse' : '')}>
            {message.role === 'agent' ? (
              <AgentAvatar small />
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[10px] font-semibold text-zinc-300">
                {(state.profile.name || 'You').slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className={cn('max-w-[85%] min-w-0', message.role === 'user' ? 'text-right' : '')}>
              <div
                className={cn(
                  'inline-block rounded-xl px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed',
                  message.role === 'user'
                    ? 'bg-white/[0.08] text-zinc-100'
                    : message.blocked
                      ? 'border border-rose-500/25 bg-rose-500/[0.06] text-zinc-300'
                      : 'border border-white/[0.07] bg-ink-850/80 text-zinc-300',
                )}
              >
                {message.role === 'agent' ? <RichText content={message.content} /> : message.content}
              </div>
              {message.role === 'agent' && message.actions?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {message.actions.map((action) => (
                    <Link
                      key={action.route + action.label}
                      to={action.route}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-500/30 bg-brand-500/[0.08] px-2.5 py-1 text-[11px] font-medium text-brand-200 transition-colors hover:border-brand-400/60 hover:bg-brand-500/15"
                    >
                      {action.label}
                    </Link>
                  ))}
                </div>
              ) : null}
              {message.role === 'agent' ? (
                <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-400">
                  {message.source === 'guardrail' ? 'guardrail · blocked' : message.source === 'gemini' ? 'gemini · live' : 'deterministic engine'}
                </p>
              ) : null}
            </div>
          </div>
        ))}
        {agentBusy ? (
          <div className="flex gap-2.5">
            <AgentAvatar small />
            <div className="rounded-xl border border-white/[0.07] bg-ink-850/80 px-3.5 py-3">
              <span className="sr-only">Agent is thinking</span>
              <span className="flex gap-1" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400/80"
                    style={{ animationDelay: `${dot * 120}ms` }}
                  />
                ))}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/[0.06] px-4 py-3">
        {state.agentMessages.length <= 2 ? (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => setDraft(prompt)}
                className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60"
              >
                {prompt}
              </button>
            ))}
          </div>
        ) : null}
        <form onSubmit={submit} className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={compact ? 1 : 2}
            placeholder="Ask what to do next…"
            aria-label="Message the career agent"
            className="max-h-32 min-h-[38px] flex-1 resize-none rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2.5 text-[12.5px] text-zinc-100 placeholder:text-zinc-500 focus:border-brand-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60"
          />
          <button
            type="submit"
            disabled={!draft.trim() || agentBusy}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-lg bg-brand-500 text-ink-950 transition-colors hover:bg-brand-400 disabled:opacity-40"
            aria-label="Send message"
          >
            <Icon name="send" size={15} />
          </button>
        </form>
        <p className="mt-2 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-400">
          <Icon name="shield" size={10} />
          Every message passes the prompt-injection shield first
        </p>
      </div>
    </div>
  );
}

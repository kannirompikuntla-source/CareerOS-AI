import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { getRole, ROLES, skillName } from '../data/roles';
import { getRoadmap } from '../data/roadmap';
import { nextBestAction } from '../lib/scoring';
import { PILLARS } from '../components/nav';
import { Icon } from '../components/icons';
import { ButtonLink, Pill, ProgressBar, ScoreRing, SectionHeading, Stat } from '../components/ui';
import { cn } from '../lib/cn';
import { ProfileSettings } from '../components/ProfileSettings';

export function Dashboard() {
  const { state, readiness, pillars, setAgentOpen } = useCareer();
  const role = getRole(state.targetRoleId);
  const next = nextBestAction(state);
  const gaps = readiness.gaps.filter((gap) => gap.gap > 0).slice(0, 5);
  const lastAgent = [...state.agentMessages].reverse().find((message) => message.role === 'agent' && message.id !== 'welcome');
  const roadmap = getRoadmap(state.targetRoleId);
  const milestonesDone = roadmap.filter((milestone) => state.completedMilestones.includes(milestone.id)).length;

  return (
    <div className="space-y-6">
      <section className="panel grid-bg relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-brand-500/[0.07] blur-3xl" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Pill tone="brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                8 pillars · one connected state
              </Pill>
              <Pill tone="neutral">Build with AI · Google for Developers</Pill>
            </div>
            <h1 className="text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-white md:text-[40px]">
              Career confusion,
              <br />
              <span className="bg-gradient-to-r from-brand-300 via-brand-400 to-violet-glow bg-clip-text text-transparent">
                compiled into clarity.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-zinc-400">
              Every lesson you verify, project you ship and milestone you close instantly recalibrates your readiness,
              roadmap, portfolio and job matches. Nothing here is a dead end.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to={state.targetRoleId ? '/roadmap' : '/discover'} size="lg" iconRight="arrow-right">
                {state.targetRoleId ? 'Continue your roadmap' : 'Choose your target role'}
              </ButtonLink>
              <button
                onClick={() => setAgentOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.08]"
              >
                <Icon name="bot" size={16} className="text-violet-glow" />
                Ask the Career Agent
              </button>
            </div>
            {!state.targetRoleId ? (
              <div className="mt-5 flex flex-wrap items-center gap-2 text-[11.5px] text-zinc-500">
                <span className="font-mono uppercase tracking-[0.12em]">Popular targets</span>
                {ROLES.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to="/discover"
                    className="rounded-full border border-white/10 px-2.5 py-1 text-zinc-300 transition-colors hover:border-brand-400/40 hover:text-brand-200"
                  >
                    {item.shortName}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-6 rounded-2xl border border-white/[0.07] bg-ink-950/50 p-5">
            <ScoreRing value={readiness.overall} size={132} stroke={9} sublabel="readiness" />
            <div className="space-y-2.5">
              <div>
                <p className="label-mono">Target role</p>
                <p className="mt-0.5 text-[13.5px] font-medium text-white">{role ? role.name : 'Not selected'}</p>
              </div>
              <div>
                <p className="label-mono">Stage</p>
                <p className="mt-0.5 text-[13px] text-zinc-300">{readiness.band}</p>
              </div>
              <div>
                <p className="label-mono">Next milestone</p>
                <p className="mt-0.5 max-w-[180px] text-[12px] leading-snug text-zinc-400">
                  {readiness.nextMilestone ? readiness.nextMilestone.title : role ? 'All sprints complete' : 'Awaiting target role'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Verified skills" value={Object.keys(state.verifiedSkills).length} hint="Proven by checkpoints, not self-ratings" icon="shield-check" />
        <Stat label="Projects shipped" value={state.projects.length} hint="Proof-of-work feeding portfolio & resume" icon="layers" tone="violet" />
        <Stat label="Applications" value={state.applications.length} hint="1-click applies with your CareerOS proof" icon="briefcase" tone="blue" />
        <Stat
          label="Milestones"
          value={`${milestonesDone}/${roadmap.length}`}
          hint={role ? 'Sprints closed on your roadmap' : 'Select a role to generate sprints'}
          icon="map"
          tone="amber"
        />
      </div>

      <ProfileSettings />

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <section className="panel flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label-mono">Highest-leverage next move</p>
              <h2 className="mt-1.5 text-lg font-semibold text-white">{next.label}</h2>
              <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-zinc-400">{next.reason}</p>
            </div>
            <span className="rounded-lg border border-brand-500/25 bg-brand-500/10 p-2 text-brand-300">
              <Icon name="target" size={16} />
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {(Object.keys(readiness.components) as Array<keyof typeof readiness.components>).map((key) => (
              <div key={key} className="flex items-center gap-3">
                <span className="w-24 font-mono text-[10.5px] uppercase tracking-[0.1em] text-zinc-500">{key}</span>
                <ProgressBar value={readiness.components[key]} className="flex-1" height="h-1" />
                <span className="w-9 text-right font-mono text-[11px] tabular-nums text-zinc-400">{readiness.components[key]}%</span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink to={next.route} size="sm" iconRight="arrow-right">
              {next.label}
            </ButtonLink>
            <ButtonLink to="/agent" variant="secondary" size="sm" icon="bot">
              Explain this score
            </ButtonLink>
          </div>
        </section>

        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <p className="label-mono">Pillar health</p>
            <span className="font-mono text-[10px] text-zinc-400">live</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {PILLARS.map((pillar) => {
              const score = pillars.find((entry) => entry.id === pillar.id)?.score ?? 0;
              return (
                <Link
                  key={pillar.id}
                  to={pillar.to}
                  className="group rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5 transition-colors hover:border-white/15 hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-2">
                    <Icon name={pillar.icon} size={13} className="text-zinc-500 group-hover:text-brand-300" />
                    <span className="truncate text-[11.5px] text-zinc-300">{pillar.label}</span>
                    <span className="ml-auto font-mono text-[10px] tabular-nums text-zinc-500">{score}%</span>
                  </div>
                  <ProgressBar value={score} className="mt-2" height="h-1" tone={score >= 70 ? 'brand' : score >= 35 ? 'amber' : 'white'} />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <section className="panel p-5">
          <SectionHeading
            eyebrow="Skill-gap diagnostic"
            title="Coverage against your target"
            description={role ? `Required proficiency for ${role.shortName}. Verify a lesson to move a bar.` : 'Pick a target role to generate your skill gaps.'}
            actions={<ButtonLink to="/learn" variant="secondary" size="sm" icon="book">Open lessons</ButtonLink>}
          />
          <div className="mt-4 space-y-3">
            {gaps.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/10 p-5 text-center text-[12px] text-zinc-500">
                {role ? 'Every required skill is verified at or above the target level.' : 'No target role selected yet.'}
              </div>
            ) : (
              gaps.map((gap) => (
                <div key={gap.skillId}>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]">
                    <span className="text-zinc-300">{gap.name}</span>
                    <span className="font-mono text-[10.5px] text-zinc-500">
                      {gap.current}/{gap.required}
                      <span className="ml-2 text-rose-300/80">−{gap.gap}</span>
                    </span>
                  </div>
                  <div className="relative">
                    <ProgressBar value={gap.covered * 100} height="h-1.5" tone="brand" />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className={cn('panel flex flex-col p-5')}>
          <div className="flex items-center justify-between">
            <p className="label-mono">Agent pulse</p>
            <Pill tone="violet">
              <Icon name="sparkles" size={10} />
              context-aware
            </Pill>
          </div>
          {lastAgent ? (
            <>
              <p className="mt-3 line-clamp-4 text-[12.5px] leading-relaxed text-zinc-300">{lastAgent.content.replace(/\*\*/g, '')}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {lastAgent.actions?.slice(0, 2).map((action) => (
                  <Link
                    key={`${action.route}-${action.label}`}
                    to={action.route}
                    className="rounded-lg border border-brand-500/30 bg-brand-500/[0.08] px-2.5 py-1 text-[11px] text-brand-200 hover:bg-brand-500/15"
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-3 text-[12.5px] leading-relaxed text-zinc-400">
              The agent reads your readiness ({readiness.overall}%), missing skills ({readiness.gaps.filter((g) => g.gap > 0).length}),
              active sprint ({readiness.nextMilestone?.title ?? 'none'}) and shipped projects ({state.projects.length}) before it answers.
            </p>
          )}
          <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-3">
            <span className="font-mono text-[10px] text-zinc-400">
              {Object.keys(state.verifiedSkills).length} verified · {state.projects.length} shipped
            </span>
            <button
              onClick={() => setAgentOpen(true)}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-300 hover:text-brand-200"
            >
              Ask the agent <Icon name="arrow-right" size={12} />
            </button>
          </div>
        </section>
      </div>

      {state.targetRoleId && gaps.length > 0 ? (
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
          largest gap · {skillName(gaps[0].skillId)} · fixes itself the moment you verify the next checkpoint
        </p>
      ) : null}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useCareer } from '../store/CareerStore';
import { getRole, ROLES, SKILLS, skillName } from '../data/roles';
import { computeReadiness } from '../lib/scoring';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, ButtonLink, Card, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';

export function Discover() {
  const { state, selectRole, setDiagnostic } = useCareer();
  const selected = getRole(state.targetRoleId);
  const [diagnosticOpen, setDiagnosticOpen] = useState(false);

  const roleScores = useMemo(
    () => Object.fromEntries(ROLES.map((role) => [role.id, computeReadiness(state, role.id)])),
    [state],
  );

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    SKILLS.forEach((skill) => map.set(skill.category, (map.get(skill.category) ?? 0) + 1));
    return Array.from(map.entries());
  }, []);

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="01 · Discover · where should I start?"
        title="Choose the archetype you want to grow into"
        description="Role archetypes are living models of the market: demand signals, salary bands and the exact skill weights used by every other module. Selecting one re-scores all eight pillars instantly — nothing you have learned is lost when you switch."
        actions={
          selected ? (
            <ButtonLink to="/roadmap" iconRight="arrow-right">
              Continue as {selected.shortName}
            </ButtonLink>
          ) : (
            <Pill tone="amber">No target role selected</Pill>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open roles tracked" value={ROLES.reduce((sum, role) => sum + role.openings, 0).toLocaleString('en-IN')} hint="Across 5 archetypes this quarter" icon="trending-up" />
        <Stat label="Fastest growing" value="+38%" hint="Full-Stack AI Engineer, YoY demand" icon="zap" tone="violet" />
        <Stat label="Median band" value="₹16–28 LPA" hint="Entry to mid-level, India" icon="briefcase" tone="blue" />
        <Stat label="Skill clusters" value={categories.length} hint="Mapped to verified proficiency" icon="database" tone="amber" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {ROLES.map((role) => {
          const active = state.targetRoleId === role.id;
          const score = roleScores[role.id].overall;
          return (
            <article
              key={role.id}
              className={cn(
                'panel relative flex flex-col p-5 transition-all duration-200',
                active ? 'border-brand-500/40 bg-brand-500/[0.04] shadow-[0_0_0_1px_rgba(61,220,151,0.15)]' : 'panel-hover',
              )}
            >
              {active ? (
                <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-brand-300">
                  <Icon name="check" size={10} /> target
                </span>
              ) : null}
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10" style={{ background: `${role.accent}14`, color: role.accent }}>
                <Icon name="target" size={17} />
              </span>
              <h2 className="text-[15.5px] font-semibold leading-snug text-white">{role.name}</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-400">{role.tagline}</p>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-white/[0.06] bg-ink-950/40 p-2.5 text-center">
                <div>
                  <p className="font-mono text-[13px] font-semibold text-white tabular-nums">{role.demand}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-400">demand</p>
                </div>
                <div>
                  <p className="font-mono text-[13px] font-semibold text-brand-300 tabular-nums">+{role.growth}%</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-400">yoy</p>
                </div>
                <div>
                  <p className="font-mono text-[13px] font-semibold text-white tabular-nums">{role.openings.toLocaleString('en-IN')}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-400">open</p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono uppercase tracking-[0.1em] text-zinc-500">your readiness</span>
                  <span className="font-mono text-zinc-300">{score}%</span>
                </div>
                <ProgressBar value={score} className="mt-1.5" tone={active ? 'brand' : 'violet'} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {role.skills.slice(0, 4).map((skill) => (
                  <span key={skill.skillId} className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[10.5px] text-zinc-400">
                    {skillName(skill.skillId)}
                  </span>
                ))}
                <span className="px-1 py-0.5 font-mono text-[10.5px] text-zinc-400">+{role.skills.length - 4}</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <span className="font-mono text-[10.5px] text-zinc-500">{role.medianSalary}</span>
                <Button
                  size="sm"
                  variant={active ? 'secondary' : 'primary'}
                  onClick={() => selectRole(role.id)}
                  disabled={active}
                  iconRight={active ? undefined : 'arrow-right'}
                >
                  {active ? 'Selected' : 'Set as target'}
                </Button>
              </div>
            </article>
          );
        })}

        <article className="panel flex flex-col justify-between border-dashed p-5">
          <div>
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-400">
              <Icon name="activity" size={17} />
            </span>
            <h2 className="text-[15.5px] font-semibold text-white">Market signals · this quarter</h2>
            <p className="mt-1 text-[12px] text-zinc-500">Demand is a weighted blend of posting volume, growth and salary movement.</p>
            <div className="mt-4 space-y-3">
              {ROLES.slice()
                .sort((a, b) => b.demand - a.demand)
                .map((role) => (
                  <div key={role.id}>
                    <div className="mb-1 flex items-center justify-between text-[11.5px]">
                      <span className="text-zinc-300">{role.shortName}</span>
                      <span className="font-mono text-[10.5px] text-zinc-500">{role.demand}</span>
                    </div>
                    <ProgressBar value={role.demand} height="h-1" tone={role.id === state.targetRoleId ? 'brand' : 'white'} />
                  </div>
                ))}
            </div>
          </div>
          <p className="mt-5 border-t border-white/[0.06] pt-3 font-mono text-[10px] leading-relaxed text-zinc-400">
            signal sources · public job feeds, developer surveys, curated hackathon participation
          </p>
        </article>
      </div>

      <Card className="border-white/[0.08]">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <Pill tone="violet">baseline diagnostic</Pill>
              {selected ? <span className="font-mono text-[10.5px] text-zinc-500">{selected.shortName} · 8 skills</span> : null}
            </div>
            <h2 className="mt-2 text-lg font-semibold text-white">Where do you honestly stand today?</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-400">
              Self-ratings seed your baseline and count toward readiness; verification can only raise them. Be honest now —
              inflated sliders show up later as gaps you cannot defend in an interview.
            </p>
          </div>
          <Button variant="secondary" size="sm" icon={diagnosticOpen ? 'x' : 'activity'} onClick={() => setDiagnosticOpen((open) => !open)}>
            {diagnosticOpen ? 'Hide diagnostic' : 'Open baseline diagnostic'}
          </Button>
        </div>

        {diagnosticOpen ? (
          selected ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {selected.skills.map((entry) => {
                const value = state.diagnostic[entry.skillId] ?? 0;
                const verified = state.verifiedSkills[entry.skillId] ?? 0;
                return (
                  <div key={entry.skillId} className="rounded-lg border border-white/[0.06] bg-ink-950/40 p-3">
                    <div className="flex items-center justify-between">
                      <label htmlFor={`diag-${entry.skillId}`} className="text-[12px] text-zinc-300">
                        {skillName(entry.skillId)}
                      </label>
                      <span className="font-mono text-[10.5px] text-zinc-500">
                        target {entry.required} · <span className="text-brand-300">verified {verified}</span>
                      </span>
                    </div>
                    <input
                      id={`diag-${entry.skillId}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={value}
                      onChange={(event) => setDiagnostic(entry.skillId, Number(event.target.value))}
                      className="mt-2 w-full accent-brand-500"
                      aria-label={`Self-rated ${skillName(entry.skillId)}`}
                    />
                    <div className="flex justify-between font-mono text-[10px] text-zinc-400">
                      <span>0</span>
                      <span className="text-zinc-400">self-rating {value}</span>
                      <span>100</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed border-amber-glow/30 bg-amber-glow/[0.04] p-4 text-[12.5px] text-amber-200/90">
              Select a target role first — the diagnostic adapts to the skills that role actually weights.
            </p>
          )
        ) : null}
      </Card>
    </div>
  );
}

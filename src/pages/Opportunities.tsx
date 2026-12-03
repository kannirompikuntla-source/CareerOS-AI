import { useMemo, useState } from 'react';
import { useCareer } from '../store/CareerStore';
import { OPPORTUNITIES } from '../data/opportunities';
import { skillName } from '../data/roles';
import { opportunityMatch } from '../lib/scoring';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';
import type { Opportunity } from '../types';

const TYPES = ['All', 'Hackathon', 'Open Source', 'Fellowship', 'Competition'] as const;

const typeIcon: Record<Opportunity['type'], string> = {
  Hackathon: 'zap',
  'Open Source': 'code',
  Fellowship: 'users',
  Competition: 'trophy',
};

export function Opportunities() {
  const { state, readiness, joinOpportunity } = useCareer();
  const [type, setType] = useState<(typeof TYPES)[number]>('All');

  const ranked = useMemo(
    () =>
      OPPORTUNITIES.map((opportunity) => ({ opportunity, match: opportunityMatch(state, opportunity) })).sort(
        (a, b) => b.match.score - a.match.score,
      ),
    [state],
  );

  const visible = type === 'All' ? ranked : ranked.filter((entry) => entry.opportunity.type === type);
  const joined = (id: string) => state.participations.some((participation) => participation.opportunityId === id);
  const readyNow = ranked.filter((entry) => entry.match.score >= 70).length;

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="05 · Opportunities · where can I participate?"
        title="Curated programs, ranked by verified skill"
        description="Hackathons, open-source programs and fellowships are matched against the proficiency you have actually proven — not the skills you listed. Joining lifts your opportunities pillar and feeds your public profile."
        actions={<Pill tone="brand">{readyNow} ready now</Pill>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Programs tracked" value={OPPORTUNITIES.length} hint="Hackathons, OSS, fellowships, comps" icon="trophy" />
        <Stat label="Matched ≥70%" value={readyNow} hint="Deterministic skill match" icon="target" tone="violet" />
        <Stat label="Joined" value={state.participations.length} hint="Each lifts the pillar by 25 points" icon="users" tone="blue" />
        <Stat label="Opportunity score" value={`${readiness.components.opportunities}%`} hint="7% of total readiness" icon="activity" tone="amber" />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {TYPES.map((option) => (
          <button
            key={option}
            onClick={() => setType(option)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[11.5px] transition-colors',
              type === option
                ? 'border-brand-500/40 bg-brand-500/10 text-brand-200'
                : 'border-white/10 text-zinc-500 hover:border-white/25 hover:text-zinc-300',
            )}
          >
            {option}
          </button>
        ))}
        <span className="ml-auto font-mono text-[10.5px] text-zinc-600">
          {state.targetRoleId ? 'weighted by your readiness' : 'pick a target role for sharper matches'}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map(({ opportunity, match }, index) => {
          const isJoined = joined(opportunity.id);
          return (
            <article key={opportunity.id} className={cn('panel panel-hover flex flex-col p-5', isJoined && 'border-brand-500/25 bg-brand-500/[0.03]')}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300">
                  <Icon name={typeIcon[opportunity.type]} size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Pill tone="neutral">{opportunity.type}</Pill>
                    <Pill tone="neutral">{opportunity.mode}</Pill>
                    {isJoined ? <Pill tone="brand">joined</Pill> : null}
                    {index < 2 && type === 'All' ? <Pill tone="violet">top match</Pill> : null}
                  </div>
                  <h2 className="mt-1.5 text-[15px] font-semibold leading-snug text-white">{opportunity.title}</h2>
                  <p className="text-[11.5px] text-zinc-500">{opportunity.org}</p>
                </div>
                <div className="text-right">
                  <p className={cn('font-mono text-lg font-semibold', match.score >= 70 ? 'text-brand-300' : match.score >= 40 ? 'text-amber-glow' : 'text-zinc-500')}>
                    {match.score}%
                  </p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-600">match</p>
                </div>
              </div>

              <p className="mt-3 text-[12.5px] leading-relaxed text-zinc-400">{opportunity.blurb}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {opportunity.requiredSkills.map((skillId) => {
                  const met = match.metSkills.includes(skillName(skillId));
                  return (
                    <span
                      key={skillId}
                      className={cn(
                        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px]',
                        met ? 'border-brand-500/30 bg-brand-500/10 text-brand-200' : 'border-white/10 bg-white/[0.02] text-zinc-500',
                      )}
                    >
                      <Icon name={met ? 'check' : 'plus'} size={9} />
                      {skillName(skillId)}
                    </span>
                  );
                })}
                <span className="px-1 py-0.5 font-mono text-[10px] text-zinc-600">min {opportunity.minProficiency}</span>
              </div>

              <div className="mt-3">
                <ProgressBar value={match.score} height="h-1" tone={match.score >= 70 ? 'brand' : 'violet'} />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <div className="flex flex-wrap gap-3 font-mono text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Icon name="clock" size={10} /> {opportunity.deadline}
                  </span>
                  <span className="flex items-center gap-1">
                    <Icon name="trophy" size={10} /> {opportunity.prize}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <a
                    href={opportunity.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[11.5px] text-zinc-300 hover:border-white/25"
                  >
                    <Icon name="external" size={12} /> Details
                  </a>
                  <Button size="sm" variant={isJoined ? 'secondary' : 'primary'} disabled={isJoined} onClick={() => joinOpportunity(opportunity.id)} icon={isJoined ? 'check' : 'plus'}>
                    {isJoined ? 'Joined' : 'Join program'}
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="panel flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="label-mono">How matching works</p>
          <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-zinc-400">
            Each program has a minimum proficiency bar per skill. Your level is the maximum of your self-rated baseline and verified
            proficiency. The score is 90% skill coverage plus 10% overall readiness — deterministic, reproducible, and recomputed the
            instant you verify a lesson.
          </p>
        </div>
        <div className="flex gap-2">
          {[0, 40, 70].map((threshold) => (
            <div key={threshold} className="text-center">
              <p className="font-mono text-sm font-semibold text-white">{ranked.filter((entry) => entry.match.score >= threshold).length}</p>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-600">≥{threshold}%</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { JOBS } from '../data/jobs';
import { LESSONS } from '../data/lessons';
import { getRole } from '../data/roles';
import { rankedJobs } from '../lib/scoring';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, Card, EmptyState, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';

const FILTERS = ['All', 'Internship', 'New-grad', 'Full-time'] as const;

export function Jobs() {
  const { state, readiness, applyToJob } = useCareer();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const role = getRole(state.targetRoleId);

  const ranked = useMemo(() => rankedJobs(state), [state]);
  const visible = filter === 'All' ? ranked : ranked.filter((entry) => entry.job.type === filter);
  const applied = (id: string) => state.applications.some((application) => application.jobId === id);
  const inRange = ranked.filter((entry) => entry.fit.fit >= 70).length;
  const top = ranked[0];

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="07 · Internships & jobs · how do I get selected?"
        title="Matched by evidence, not keywords"
        description="Every posting is scored against your verified proficiency with the same deterministic engine that powers your readiness. Missing prerequisites are listed explicitly, with the lesson that closes them."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((option) => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[11.5px] transition-colors',
                  filter === option ? 'border-brand-500/40 bg-brand-500/10 text-brand-200' : 'border-white/10 text-zinc-500 hover:border-white/25 hover:text-zinc-300',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Live roles" value={JOBS.length} hint="Matched against your evidence" icon="briefcase" />
        <Stat label="Above 70% fit" value={inRange} hint="Apply with proof-of-work" icon="target" tone="violet" />
        <Stat label="Applications" value={state.applications.length} hint={`${readiness.components.applications}% of the application pillar`} icon="send" tone="blue" />
        <Stat label="Top match" value={top ? `${top.fit.fit}%` : '—'} hint={top ? `${top.job.title} · ${top.job.company}` : 'No roles yet'} icon="trending-up" tone="amber" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-3">
          {visible.map(({ job, fit }) => {
            const isApplied = applied(job.id);
            const roleMatch = state.targetRoleId === job.roleId;
            const lessonFor = (skillId: string) => LESSONS.find((lesson) => lesson.skillId === skillId);
            return (
              <article key={job.id} className={cn('panel panel-hover p-5', isApplied && 'border-brand-500/25 bg-brand-500/[0.03]')}>
                <div className="flex flex-wrap items-start gap-4">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-[13px] font-semibold"
                    style={{ background: `${job.accent}1a`, color: job.accent, border: `1px solid ${job.accent}33` }}
                  >
                    {job.company.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-[15px] font-semibold text-white">{job.title}</h2>
                      {roleMatch ? <Pill tone="brand">your track</Pill> : null}
                      {isApplied ? <Pill tone="brand">applied</Pill> : null}
                    </div>
                    <p className="text-[12px] text-zinc-400">
                      {job.company} · {job.location} · {job.type}
                    </p>
                    <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-zinc-500">{job.blurb}</p>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {job.skills.map((skill) => {
                        const current = Math.max(state.verifiedSkills[skill.skillId] ?? 0, state.diagnostic[skill.skillId] ?? 0);
                        const met = current >= skill.required;
                        return (
                          <span
                            key={skill.skillId}
                            className={cn(
                              'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px]',
                              met ? 'border-brand-500/30 bg-brand-500/10 text-brand-200' : 'border-white/10 bg-white/[0.02] text-zinc-500',
                            )}
                          >
                            <Icon name={met ? 'check' : 'plus'} size={9} />
                            {skill.skillId.replace('-', ' ')}
                            <span className="text-[9px] opacity-60">{current}/{skill.required}</span>
                          </span>
                        );
                      })}
                    </div>

                    {fit.missing.length > 0 ? (
                      <div className="mt-3 rounded-lg border border-amber-glow/20 bg-amber-glow/[0.04] p-2.5">
                        <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-amber-glow/90">missing prerequisites</p>
                        <ul className="mt-1 space-y-0.5">
                          {fit.missing.slice(0, 3).map((missing) => {
                            const lesson = lessonFor(missing.skillId);
                            return (
                              <li key={missing.skillId} className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                                <span>
                                  {missing.name} · {missing.current}/{missing.required}
                                </span>
                                {lesson ? (
                                  <Link to={`/learn?lesson=${lesson.id}`} className="shrink-0 font-mono text-[10px] text-brand-300 hover:text-brand-200">
                                    close with lesson →
                                  </Link>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : (
                      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-brand-300">
                        <Icon name="check" size={11} /> all prerequisites met — strongest application window
                      </p>
                    )}
                  </div>

                  <div className="w-full shrink-0 sm:w-[150px]">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-600">fit</span>
                      <span className={cn('font-mono text-2xl font-semibold', fit.fit >= 70 ? 'text-brand-300' : fit.fit >= 40 ? 'text-amber-glow' : 'text-zinc-500')}>
                        {fit.fit}%
                      </span>
                    </div>
                    <ProgressBar value={fit.fit} className="mt-1" height="h-1" tone={fit.fit >= 70 ? 'brand' : 'violet'} />
                    <p className="mt-2 font-mono text-[10px] text-zinc-500">{job.stipend}</p>
                    <p className="font-mono text-[9.5px] text-zinc-600">posted {job.posted}</p>
                    <Button
                      size="sm"
                      className="mt-2 w-full"
                      variant={isApplied ? 'secondary' : 'primary'}
                      disabled={isApplied}
                      onClick={() => applyToJob(job.id)}
                      icon={isApplied ? 'check' : 'send'}
                    >
                      {isApplied ? 'Applied' : '1-click apply'}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
          {visible.length === 0 ? (
            <EmptyState icon="briefcase" title="No roles in this filter" description="Try another employment type — or raise your fit by verifying a lesson." />
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <p className="label-mono">Application strategy</p>
            <div className="mt-3 space-y-2.5 text-[11.5px]">
              <div className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                <p className="text-zinc-400"><span className="text-zinc-200">≥70%</span> — apply now. Your evidence already clears the bar.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-glow" />
                <p className="text-zinc-400"><span className="text-zinc-200">40–69%</span> — one lesson or project away. Close the top prerequisite first.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-600" />
                <p className="text-zinc-400"><span className="text-zinc-200">&lt;40%</span> — keep building. Applying now burns credibility.</p>
              </div>
            </div>
          </Card>

          <Card>
            <p className="label-mono">What gets attached</p>
            <ul className="mt-3 space-y-2 text-[11.5px] text-zinc-400">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2"><Icon name="shield-check" size={12} className="text-brand-400" /> verified skills</span>
                <span className="font-mono text-zinc-300">{Object.keys(state.verifiedSkills).length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2"><Icon name="layers" size={12} className="text-violet-glow" /> shipped projects</span>
                <span className="font-mono text-zinc-300">{state.projects.length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2"><Icon name="map" size={12} className="text-amber-glow" /> closed milestones</span>
                <span className="font-mono text-zinc-300">{state.completedMilestones.length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2"><Icon name="file-text" size={12} className="text-sky-300" /> resume snapshot</span>
                <span className="font-mono text-brand-300">live</span>
              </li>
            </ul>
            <p className="mt-3 border-t border-white/[0.06] pt-3 font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-600">
              target · {role ? role.shortName : 'select a role'} · readiness {readiness.overall}%
            </p>
          </Card>

          <Card className="border-violet-glow/20 bg-violet-glow/[0.03]">
            <div className="flex items-center gap-2">
              <Icon name="sparkles" size={14} className="text-[#c9c2ff]" />
              <p className="text-[12.5px] font-medium text-white">Weakest link</p>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
              {readiness.gaps.filter((gap) => gap.gap > 0)[0]
                ? `${readiness.gaps.filter((gap) => gap.gap > 0)[0].name} is ${readiness.gaps.filter((gap) => gap.gap > 0)[0].gap} points below the target for ${role?.shortName}. Closing it lifts every match on this page.`
                : 'No weighted gaps remain for your target role. Focus on shipping and applying.'}
            </p>
            <Link to="/learn" className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-300 hover:text-brand-200">
              Open the lesson <Icon name="arrow-right" size={12} />
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

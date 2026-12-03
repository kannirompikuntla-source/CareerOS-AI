import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { getRole, skillName } from '../data/roles';
import { getRoadmap } from '../data/roadmap';
import { LESSON_MAP } from '../data/lessons';
import { BRIEF_MAP } from '../data/projects';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, ButtonLink, EmptyState, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';

export function Roadmap() {
  const { state, readiness, completeMilestone } = useCareer();
  const role = getRole(state.targetRoleId);
  const milestones = getRoadmap(state.targetRoleId);
  const completed = milestones.filter((milestone) => state.completedMilestones.includes(milestone.id)).length;
  const activeIndex = milestones.findIndex((milestone) => !state.completedMilestones.includes(milestone.id));

  if (!role) {
    return (
      <div className="space-y-6">
        <SectionHeading eyebrow="02 · Roadmap · what's next?" title="Your sprint plan starts with a target" />
        <EmptyState
          icon="map"
          title="No target role yet"
          description="Roadmaps are sequenced against a role archetype. Pick one in Discover and a 12-week, six-sprint plan appears here."
          action={<ButtonLink to="/discover" iconRight="arrow-right">Open Discover</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="02 · Roadmap · what's next?"
        title={`${role.shortName} · 12-week sprint plan`}
        description="Each sprint has one milestone, one evidence standard and one linked project. Completing a milestone unlocks the next sprint, opens its project brief in Build and recomputes readiness everywhere."
        actions={<ButtonLink to="/learn" variant="secondary" icon="book">Open linked lessons</ButtonLink>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Sprints closed" value={`${completed}/${milestones.length}`} hint="Every sprint ends in evidence" icon="map" />
        <Stat label="Active sprint" value={activeIndex >= 0 ? `Sprint ${milestones[activeIndex].sprint}` : 'Done'} hint={activeIndex >= 0 ? milestones[activeIndex].stage : 'All sprints complete'} icon="play" tone="violet" />
        <Stat label="Roadmap score" value={`${readiness.components.roadmap}%`} hint="14% of total readiness" icon="activity" tone="blue" />
        <Stat label="Lessons pending" value={milestones.flatMap((m) => m.lessonIds).filter((id) => !state.completedLessons.includes(id)).length} hint="Checkpoints inside this plan" icon="book" tone="amber" />
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between">
          <p className="label-mono">Sprint timeline</p>
          <span className="font-mono text-[10.5px] text-zinc-500">{Math.round((completed / milestones.length) * 100)}% complete</span>
        </div>
        <div className="mt-4 flex items-center">
          {milestones.map((milestone, index) => {
            const done = state.completedMilestones.includes(milestone.id);
            const active = index === activeIndex;
            return (
              <div key={milestone.id} className={cn('flex items-center', index < milestones.length - 1 ? 'flex-1' : '')}>
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[10px]',
                      done
                        ? 'border-brand-500/50 bg-brand-500/15 text-brand-300'
                        : active
                          ? 'border-brand-400 bg-brand-500 text-ink-950'
                          : 'border-white/10 bg-white/[0.03] text-zinc-400',
                    )}
                  >
                    {done ? <Icon name="check" size={12} /> : milestone.sprint}
                  </span>
                  <span className={cn('hidden whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.08em] sm:block', active ? 'text-brand-300' : 'text-zinc-400')}>
                    {milestone.stage}
                  </span>
                </div>
                {index < milestones.length - 1 ? (
                  <div className={cn('mx-2 h-px flex-1', done ? 'bg-brand-500/40' : 'bg-white/[0.08]')} />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative space-y-4">
        {milestones.map((milestone, index) => {
          const done = state.completedMilestones.includes(milestone.id);
          const unlocked = index === 0 || state.completedMilestones.includes(milestones[index - 1].id);
          const lessonsDone = milestone.lessonIds.filter((id) => state.completedLessons.includes(id)).length;
          const ready = milestone.lessonIds.length === 0 || lessonsDone === milestone.lessonIds.length;
          const project = milestone.projectId ? BRIEF_MAP[milestone.projectId] : null;
          const shipped = project ? state.projects.some((entry) => entry.briefId === project.id) : false;

          return (
            <div
              key={milestone.id}
              className={cn(
                'panel relative p-5 transition-colors',
                done ? 'border-brand-500/25 bg-brand-500/[0.03]' : unlocked ? 'border-white/[0.1]' : 'opacity-60',
              )}
            >
              <div className="flex flex-wrap items-start gap-4">
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-[12px]',
                    done ? 'border-brand-500/40 bg-brand-500/15 text-brand-300' : 'border-white/10 bg-white/[0.03] text-zinc-400',
                  )}
                >
                  {done ? <Icon name="check" size={16} /> : `0${milestone.sprint}`}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-white">{milestone.title}</h2>
                    <Pill tone={done ? 'brand' : unlocked ? 'neutral' : 'amber'}>
                      {done ? 'completed' : unlocked ? 'open' : 'locked'}
                    </Pill>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                      sprint {milestone.sprint} · {milestone.stage}
                    </span>
                  </div>
                  <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-zinc-400">{milestone.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 font-mono text-[10.5px] text-zinc-400">
                      skill · {skillName(milestone.skillId)}
                    </span>
                    {milestone.lessonIds.map((id) => {
                      const lesson = LESSON_MAP[id];
                      const lessonDone = state.completedLessons.includes(id);
                      return (
                        <Link
                          key={id}
                          to={`/learn?lesson=${id}`}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] transition-colors',
                            lessonDone
                              ? 'border-brand-500/30 bg-brand-500/10 text-brand-200'
                              : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-zinc-200',
                          )}
                        >
                          <Icon name={lessonDone ? 'check' : 'book'} size={11} />
                          {lesson?.title ?? id}
                        </Link>
                      );
                    })}
                    {project ? (
                      <Link
                        to="/build"
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] transition-colors',
                          shipped
                            ? 'border-violet-glow/30 bg-violet-glow/10 text-[#c9c2ff]'
                            : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25',
                        )}
                      >
                        <Icon name="layers" size={11} />
                        {project.title}
                      </Link>
                    ) : null}
                  </div>

                  <p className="mt-3 flex items-start gap-1.5 text-[11.5px] text-zinc-500">
                    <Icon name="shield-check" size={12} className="mt-0.5 shrink-0 text-zinc-400" />
                    <span>Evidence required: {milestone.evidence}</span>
                  </p>
                </div>

                <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto">
                  <div className="min-w-[150px]">
                    <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
                      <span>lessons</span>
                      <span>
                        {lessonsDone}/{milestone.lessonIds.length}
                      </span>
                    </div>
                    <ProgressBar value={(lessonsDone / Math.max(1, milestone.lessonIds.length)) * 100} className="mt-1" height="h-1" />
                  </div>
                  <Button
                    size="sm"
                    variant={done ? 'secondary' : 'primary'}
                    disabled={done || !unlocked || !ready}
                    onClick={() => completeMilestone(milestone.id)}
                    icon={done ? 'check' : undefined}
                  >
                    {done ? 'Completed' : ready ? 'Complete milestone' : `Verify ${milestone.lessonIds.length - lessonsDone} lesson(s)`}
                  </Button>
                  {!ready && unlocked && milestone.lessonIds.length > 0 ? (
                    <Link to={`/learn?lesson=${milestone.lessonIds.find((id) => !state.completedLessons.includes(id))}`} className="text-center font-mono text-[10px] text-brand-300 hover:text-brand-200">
                      resume lesson →
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

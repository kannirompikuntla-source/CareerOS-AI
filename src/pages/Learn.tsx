import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { LESSONS, LESSON_MAP } from '../data/lessons';
import { getRole, skillName } from '../data/roles';
import { roleLessons, skillLevel } from '../lib/scoring';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, ButtonLink, EmptyState, Modal, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';
import type { Lesson } from '../types';

type Filter = 'roadmap' | 'all' | 'verified';

export function Learn() {
  const { state, completeLesson } = useCareer();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('roadmap');
  const [answer, setAnswer] = useState<number | null>(null);
  const [result, setResult] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const role = getRole(state.targetRoleId);
  const roadmapLessonIds = useMemo(() => (role ? roleLessons(role) : []), [role]);

  const openLessonId = params.get('lesson');
  const activeLesson = openLessonId ? LESSON_MAP[openLessonId] : undefined;

  const lessons = useMemo(() => {
    const base = filter === 'roadmap' && role ? LESSONS.filter((lesson) => roadmapLessonIds.includes(lesson.id)) : LESSONS;
    if (filter === 'verified') return base.filter((lesson) => state.completedLessons.includes(lesson.id));
    return base;
  }, [filter, role, roadmapLessonIds, state.completedLessons]);

  const openLesson = (lesson: Lesson) => {
    setAnswer(null);
    setResult('idle');
    setParams({ lesson: lesson.id });
  };

  const closeLesson = () => {
    setAnswer(null);
    setResult('idle');
    setParams({});
  };

  const verify = () => {
    if (!activeLesson || answer === null) return;
    if (answer === activeLesson.quiz.answer) {
      completeLesson(activeLesson.id);
      setResult('correct');
    } else {
      setResult('wrong');
    }
  };

  const nextLesson = lessons.find((lesson) => !state.completedLessons.includes(lesson.id) && lesson.id !== activeLesson?.id);
  const verified = state.completedLessons.length;
  const gain = activeLesson && skillLevel(state, activeLesson.skillId) >= 90 ? 4 : 12;

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="03 · Learn & upskill · what should I learn?"
        title="Micro-lessons that end in verified proficiency"
        description="Every checkpoint is a skill verification. Pass it and the store records real proficiency — which immediately lifts readiness, opens roadmap milestones and re-ranks opportunities and jobs."
        actions={
          <div className="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
            {(['roadmap', 'all', 'verified'] as Filter[]).map((option) => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-[11.5px] capitalize transition-colors',
                  filter === option ? 'bg-white/[0.09] text-white' : 'text-zinc-500 hover:text-zinc-300',
                )}
              >
                {option === 'roadmap' ? 'My roadmap' : option}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Lessons verified" value={`${verified}/${LESSONS.length}`} hint="Each pass adds 4–12 proficiency" icon="check" />
        <Stat label="Verified skills" value={Object.keys(state.verifiedSkills).length} hint="Proven by checkpoints" icon="shield-check" tone="violet" />
        <Stat
          label="Learning score"
          value={`${roadmapLessonIds.filter((id) => state.completedLessons.includes(id)).length}/${roadmapLessonIds.length}`}
          hint="Roadmap lessons completed"
          icon="book"
          tone="blue"
        />
        <Stat label="Readiness impact" value="10%" hint="Learning weight in the deterministic model" icon="activity" tone="amber" />
      </div>

      {filter === 'roadmap' && !role ? (
        <EmptyState
          icon="compass"
          title="Choose a target role first"
          description="Your roadmap filters lessons down to the ones that actually move your target role forward."
          action={<ButtonLink to="/discover" iconRight="arrow-right">Open Discover</ButtonLink>}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lessons.map((lesson) => {
          const done = state.completedLessons.includes(lesson.id);
          const onRoadmap = roadmapLessonIds.includes(lesson.id);
          const level = skillLevel(state, lesson.skillId);
          const lessonGain = level >= 90 ? 4 : 12;
          return (
            <article key={lesson.id} className={cn('panel panel-hover flex flex-col p-4', done && 'border-brand-500/25 bg-brand-500/[0.03]')}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill tone={done ? 'brand' : 'neutral'}>{done ? 'verified' : lesson.level}</Pill>
                  {onRoadmap ? <Pill tone="violet">roadmap</Pill> : null}
                </div>
                <span className="flex items-center gap-1 font-mono text-[10.5px] text-zinc-500">
                  <Icon name="clock" size={11} /> {lesson.minutes}m
                </span>
              </div>
              <h2 className="mt-2.5 text-[14px] font-semibold leading-snug text-white">{lesson.title}</h2>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-zinc-500">{lesson.summary}</p>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-zinc-500">
                  <span className="truncate">{skillName(lesson.skillId)}</span>
                  <span className={done ? 'text-brand-300' : ''}>{level}/100</span>
                </div>
                <ProgressBar value={level} height="h-1" />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-600">{done ? `+${lessonGain} applied` : 'checkpoint'}</span>
                <Button size="sm" variant={done ? 'secondary' : 'primary'} onClick={() => openLesson(lesson)} icon={done ? 'refresh' : 'play'}>
                  {done ? 'Revisit' : 'Start lesson'}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {lessons.length === 0 && filter === 'verified' ? (
        <EmptyState icon="book" title="No verified lessons yet" description="Pass your first checkpoint and it will appear here — with the exact proficiency it added." />
      ) : null}

      <Modal
        open={Boolean(activeLesson)}
        onClose={closeLesson}
        title={activeLesson?.title ?? 'Lesson'}
        subtitle={activeLesson ? `${skillName(activeLesson.skillId)} · ${activeLesson.minutes} min · ${activeLesson.level}` : undefined}
        width="max-w-2xl"
        footer={
          activeLesson ? (
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-zinc-500">
                {state.completedLessons.includes(activeLesson.id) ? 'already verified' : `passing adds +${gain} proficiency`}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={closeLesson}>
                  Close
                </Button>
                {result === 'correct' ? (
                  nextLesson ? (
                    <Button size="sm" iconRight="arrow-right" onClick={() => openLesson(nextLesson)}>
                      Next lesson
                    </Button>
                  ) : (
                    <ButtonLink size="sm" to="/roadmap" iconRight="arrow-right">
                      Back to roadmap
                    </ButtonLink>
                  )
                ) : (
                  <Button size="sm" onClick={verify} disabled={answer === null}>
                    Verify &amp; earn +{gain}
                  </Button>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {activeLesson ? (
          <div className="space-y-5">
            <p className="text-[13px] leading-relaxed text-zinc-400">{activeLesson.summary}</p>
            <div>
              <p className="label-mono mb-2">Key ideas</p>
              <ul className="space-y-2">
                {activeLesson.points.map((point) => (
                  <li key={point} className="flex gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5 text-[12px] leading-relaxed text-zinc-300">
                    <Icon name="check" size={13} className="mt-0.5 shrink-0 text-brand-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-ink-950/50 p-4">
              <div className="flex items-center justify-between">
                <p className="label-mono">Skill-verification checkpoint</p>
                {result === 'correct' ? <Pill tone="brand">verified · +{gain}</Pill> : null}
              </div>
              <p className="mt-2 text-[13px] font-medium text-white">{activeLesson.quiz.question}</p>
              <div className="mt-3 grid gap-2">
                {activeLesson.quiz.options.map((option, index) => {
                  const selected = answer === index;
                  const correct = result === 'correct' && index === activeLesson.quiz.answer;
                  const wrong = result === 'wrong' && selected;
                  return (
                    <button
                      key={option}
                      onClick={() => {
                        if (result === 'correct') return;
                        setAnswer(index);
                        setResult('idle');
                      }}
                      disabled={result === 'correct'}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[12.5px] transition-colors',
                        correct
                          ? 'border-brand-500/50 bg-brand-500/10 text-brand-100'
                          : wrong
                            ? 'border-rose-500/40 bg-rose-500/[0.08] text-rose-200'
                            : selected
                              ? 'border-brand-400/40 bg-white/[0.06] text-white'
                              : 'border-white/[0.08] text-zinc-400 hover:border-white/20 hover:text-zinc-200',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border font-mono text-[9px]',
                          selected ? 'border-brand-400 text-brand-300' : 'border-white/20 text-zinc-600',
                        )}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      {option}
                    </button>
                  );
                })}
              </div>
              {result === 'wrong' ? (
                <p className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] p-2.5 text-[11.5px] text-rose-200">
                  Not quite — nothing was recorded. {activeLesson.quiz.explanation}
                </p>
              ) : null}
              {result === 'correct' ? (
                <div className="mt-3 rounded-lg border border-brand-500/30 bg-brand-500/[0.07] p-3 text-[11.5px] text-brand-100">
                  <p className="font-medium text-brand-200">Proficiency verified. CareerOS recalculated readiness, roadmap unlocks, opportunities and job fits.</p>
                  <p className="mt-1 text-brand-100/80">{activeLesson.quiz.explanation}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

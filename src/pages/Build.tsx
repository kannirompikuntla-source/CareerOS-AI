import { useMemo, useState } from 'react';
import { useCareer } from '../store/CareerStore';
import { PROJECT_BRIEFS } from '../data/projects';
import { getRole, skillName } from '../data/roles';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, Card, EmptyState, Modal, Pill, ProgressBar, SectionHeading, Stat } from '../components/ui';
import type { ProjectBrief } from '../types';

export function Build() {
  const { state, readiness, submitProject, updateProject } = useCareer();
  const role = getRole(state.targetRoleId);
  const [openBriefId, setOpenBriefId] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const briefs = useMemo(() => {
    const score = (brief: ProjectBrief) => (role && brief.roleTags.includes(role.id) ? 1 : 0);
    return [...PROJECT_BRIEFS].sort((a, b) => score(b) - score(a) || b.impact - a.impact);
  }, [role]);

  const openBrief = briefs.find((brief) => brief.id === openBriefId);
  const shipped = (briefId: string) => state.projects.some((project) => project.briefId === briefId);
  const totalImpact = PROJECT_BRIEFS.reduce((sum, brief) => sum + brief.impact, 0);

  const openModal = (brief: ProjectBrief) => {
    const existing = state.projects.find((project) => project.briefId === brief.id);
    setOpenBriefId(brief.id);
    setRepoUrl(existing?.repoUrl ?? '');
    setDemoUrl(existing?.demoUrl ?? '');
    setNotes(existing?.notes ?? '');
    setError(null);
  };

  const handleSubmit = () => {
    if (!openBrief) return;
    const payload = { briefId: openBrief.id, repoUrl, demoUrl, notes };
    const result = shipped(openBrief.id) ? updateProject(payload) : submitProject(payload);
    if (!result.ok) {
      setError(result.error ?? 'Submission rejected.');
      return;
    }
    setOpenBriefId(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="04 · Build & showcase · what can I create?"
        title="Proof-of-work beats promises"
        description="Guided briefs with a real evidence bar. Submit a repository and a live demo and CareerOS verifies the URLs, scores the impact, adds it to your portfolio and rewrites your resume."
        actions={<Pill tone="violet">{state.projects.length} shipped</Pill>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Projects shipped" value={`${state.projects.length}/${PROJECT_BRIEFS.length}`} hint="Each adds up to 24 impact points" icon="layers" />
        <Stat label="Build score" value={`${readiness.components.build}%`} hint="16% of total readiness" icon="activity" tone="violet" />
        <Stat label="Portfolio impact" value={`${state.projects.reduce((sum, project) => sum + (PROJECT_BRIEFS.find((b) => b.id === project.briefId)?.impact ?? 0), 0)}/${totalImpact}`} hint="Weighted by brief difficulty" icon="trending-up" tone="blue" />
        <Stat
          label="URLs validated"
          value={state.projects.reduce((count, project) => count + 1 + (project.demoUrl ? 1 : 0), 0)}
          hint="javascript: and malformed links blocked"
          icon="shield-check"
          tone="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <p className="label-mono">Guided project briefs</p>
          {briefs.map((brief) => {
            const isShipped = shipped(brief.id);
            const forRole = role ? brief.roleTags.includes(role.id) : false;
            return (
              <article key={brief.id} className={cn('panel panel-hover p-5', isShipped && 'border-brand-500/25 bg-brand-500/[0.03]')}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Pill tone={brief.difficulty === 'Advanced' ? 'rose' : brief.difficulty === 'Core' ? 'violet' : 'neutral'}>
                        {brief.difficulty}
                      </Pill>
                      {forRole ? <Pill tone="brand">for {role!.shortName}</Pill> : null}
                      {isShipped ? <Pill tone="brand">shipped</Pill> : null}
                    </div>
                    <h2 className="mt-2 text-[15px] font-semibold text-white">{brief.title}</h2>
                    <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-zinc-400">{brief.brief}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-semibold text-brand-300">+{brief.impact}</p>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-600">impact</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {brief.skills.map((skillId) => (
                    <span key={skillId} className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[10.5px] text-zinc-400">
                      {skillName(skillId)}
                    </span>
                  ))}
                  <span className="flex items-center gap-1 px-1 py-0.5 font-mono text-[10.5px] text-zinc-600">
                    <Icon name="clock" size={10} /> ~{brief.hours}h
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="truncate font-mono text-[10px] text-zinc-600">{brief.requirements.length} requirements · {brief.stretch.length} stretch goals</span>
                  <Button size="sm" variant={isShipped ? 'secondary' : 'primary'} onClick={() => openModal(brief)} icon={isShipped ? 'external' : 'plus'}>
                    {isShipped ? 'Update submission' : 'Open brief'}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between">
              <p className="label-mono">Your portfolio</p>
              <span className="font-mono text-[10.5px] text-zinc-500">{state.projects.length} items</span>
            </div>
            {state.projects.length === 0 ? (
              <p className="mt-3 rounded-lg border border-dashed border-white/10 p-4 text-[12px] leading-relaxed text-zinc-500">
                Nothing shipped yet. Your first submission instantly populates the portfolio, the public profile and every resume export.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {state.projects.map((project) => {
                  const brief = PROJECT_BRIEFS.find((entry) => entry.id === project.briefId);
                  return (
                    <li key={project.id} className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
                      <div className="flex items-center gap-2">
                        <Icon name="check" size={12} className="text-brand-400" />
                        <p className="flex-1 truncate text-[12px] font-medium text-zinc-200">{brief?.title ?? project.briefId}</p>
                        <Pill tone="brand">verified</Pill>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10.5px] text-zinc-400 hover:text-brand-200">
                          <Icon name="github" size={11} /> repo
                        </a>
                        {project.demoUrl ? (
                          <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10.5px] text-zinc-400 hover:text-brand-200">
                            <Icon name="external" size={11} /> live demo
                          </a>
                        ) : null}
                        <span className="ml-auto font-mono text-[9.5px] text-zinc-600">{new Date(project.submittedAt).toLocaleDateString()}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <p className="label-mono">Build readiness</p>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex-1">
                <ProgressBar value={readiness.components.build} height="h-2" />
                <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-500">
                  Impact is capped at 100 and weighted by repository and demo completeness. Missing a live demo keeps 85% of the value — an unlinked repo keeps only half.
                </p>
              </div>
              <span className="font-mono text-xl font-semibold text-white">{readiness.components.build}%</span>
            </div>
          </Card>

          <Card className="border-amber-glow/20 bg-amber-glow/[0.03]">
            <div className="flex items-center gap-2">
              <Icon name="shield" size={14} className="text-amber-glow" />
              <p className="text-[12.5px] font-medium text-amber-100">URL guardrail active</p>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
              Only <code className="font-mono text-zinc-300">http(s)</code> links to real domains are accepted. Credentials, whitespace,
              <code className="font-mono text-zinc-300"> javascript:</code> and <code className="font-mono text-zinc-300">data:</code> schemes are rejected and logged.
            </p>
          </Card>
        </div>
      </div>

      {state.projects.length === 0 ? (
        <EmptyState
          icon="rocket"
          title="Your first ship is the unlock"
          description="Pick the brief that matches your role — the RAG Study Buddy and the OSS contribution are the fastest ways to produce verifiable proof."
        />
      ) : null}

      <Modal
        open={Boolean(openBrief)}
        onClose={() => setOpenBriefId(null)}
        title={openBrief?.title ?? 'Project brief'}
        subtitle={openBrief ? `${openBrief.difficulty} · ~${openBrief.hours}h · +${openBrief.impact} impact` : undefined}
        width="max-w-2xl"
        footer={
          openBrief ? (
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-zinc-500">proof-of-work is verified before it is scored</span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setOpenBriefId(null)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSubmit} icon="layers">
                  {shipped(openBrief.id) ? 'Update proof-of-work' : 'Submit proof-of-work'}
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {openBrief ? (
          <div className="space-y-5">
            <p className="text-[13px] leading-relaxed text-zinc-400">{openBrief.brief}</p>
            <div>
              <p className="label-mono mb-2">Definition of done</p>
              <ul className="space-y-1.5">
                {openBrief.requirements.map((requirement) => (
                  <li key={requirement} className="flex gap-2 text-[12.5px] text-zinc-300">
                    <Icon name="check" size={13} className="mt-0.5 shrink-0 text-brand-400" />
                    {requirement}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label-mono mb-2">Stretch goals</p>
              <ul className="space-y-1">
                {openBrief.stretch.map((goal) => (
                  <li key={goal} className="flex gap-2 text-[12px] text-zinc-500">
                    <Icon name="plus" size={12} className="mt-0.5 shrink-0 text-zinc-600" />
                    {goal}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-ink-950/50 p-4">
              <p className="label-mono">Submit proof-of-work</p>
              <div>
                <label htmlFor="repo-url" className="mb-1 block text-[11.5px] text-zinc-400">
                  Repository URL <span className="text-rose-300">*</span>
                </label>
                <input
                  id="repo-url"
                  value={repoUrl}
                  onChange={(event) => {
                    setRepoUrl(event.target.value);
                    setError(null);
                  }}
                  placeholder="https://github.com/you/project"
                  className="w-full rounded-lg border border-white/10 bg-ink-900 px-3 py-2 font-mono text-[12px] text-zinc-100 placeholder:text-zinc-600 focus:border-brand-500/50 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="demo-url" className="mb-1 block text-[11.5px] text-zinc-400">
                  Live demo URL <span className="text-zinc-600">(optional)</span>
                </label>
                <input
                  id="demo-url"
                  value={demoUrl}
                  onChange={(event) => {
                    setDemoUrl(event.target.value);
                    setError(null);
                  }}
                  placeholder="https://project.vercel.app"
                  className="w-full rounded-lg border border-white/10 bg-ink-900 px-3 py-2 font-mono text-[12px] text-zinc-100 placeholder:text-zinc-600 focus:border-brand-500/50 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="arch-notes" className="mb-1 block text-[11.5px] text-zinc-400">
                  Architecture notes
                </label>
                <textarea
                  id="arch-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  maxLength={800}
                  placeholder="How it works, what you traded off, what you would do next…"
                  className="w-full resize-none rounded-lg border border-white/10 bg-ink-900 px-3 py-2 text-[12px] text-zinc-100 placeholder:text-zinc-600 focus:border-brand-500/50 focus:outline-none"
                />
              </div>
              {error ? (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/[0.08] p-2.5 text-[11.5px] text-rose-200" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

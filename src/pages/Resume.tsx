import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { getRole, skillName } from '../data/roles';
import { getRoadmap } from '../data/roadmap';
import { PROJECT_BRIEFS } from '../data/projects';
import { OPPORTUNITY_MAP } from '../data/opportunities';
import { maskEmail, maskPhone, validateUrl } from '../lib/security';
import { Button, Pill, Toggle } from '../components/ui';
import { Icon } from '../components/icons';

export function Resume() {
  const { state, readiness, togglePrivacy } = useCareer();
  const role = getRole(state.targetRoleId);
  const email = state.privacyMode ? maskEmail(state.profile.email) : state.profile.email;
  const phone = state.privacyMode ? maskPhone(state.profile.phone) : state.profile.phone;
  const skills = Object.entries(state.verifiedSkills).sort((a, b) => b[1] - a[1]);
  const milestones = getRoadmap(state.targetRoleId).filter((milestone) => state.completedMilestones.includes(milestone.id));
  const participations = state.participations
    .map((participation) => OPPORTUNITY_MAP[participation.opportunityId])
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-[900px] space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label-mono">07 · Auto-compiled resume</p>
          <h1 className="mt-1 text-xl font-semibold text-white">Printable / exportable resume</h1>
          <p className="mt-1 text-[12px] text-zinc-500">
            Compiled from {state.completedLessons.length} verified lessons, {skills.length} skills and {state.projects.length} shipped projects.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
            <Toggle checked={state.privacyMode} onChange={() => togglePrivacy()} label="Mask PII" />
          </div>
          <Button variant="secondary" size="md" icon="arrow-right" onClick={() => window.history.back()}>
            Back
          </Button>
          <Button size="md" icon="printer" onClick={() => window.print()}>
            Print / Save as PDF
          </Button>
        </div>
      </div>

      <article className="print-sheet overflow-hidden rounded-2xl bg-[#fbfbf9] text-[#16181a] shadow-2xl">
        <header className="border-b border-black/10 px-8 pb-5 pt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">{state.profile.name || 'Your name'}</h2>
              <p className="mt-0.5 text-[13px] text-[#4b5563]">{state.profile.headline || 'Add a headline in Professional Identity'}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10.5px] text-[#5b6470]">
                <span>{email}</span>
                <span>{phone}</span>
                <span>{state.profile.location}</span>
              </p>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10.5px]">
                {validateUrl(state.profile.github).valid ? <a href={validateUrl(state.profile.github).url} className="text-[#0f766e] underline-offset-2 hover:underline">{state.profile.github}</a> : null}
                {validateUrl(state.profile.linkedin).valid ? <a href={validateUrl(state.profile.linkedin).url} className="text-[#0f766e] underline-offset-2 hover:underline">{state.profile.linkedin}</a> : null}
              </p>
            </div>
            <div className="rounded-lg border border-black/10 px-3 py-2 text-right">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#6b7280]">CareerOS readiness</p>
              <p className="font-mono text-xl font-semibold text-[#0f766e]">{readiness.overall}%</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#6b7280]">{role ? role.shortName : 'no target role'} · {readiness.band}</p>
            </div>
          </div>
          {state.privacyMode ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded border border-amber-300/60 bg-amber-50 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-amber-700">
              <Icon name="eye-off" size={10} /> privacy mode · contact details masked
            </p>
          ) : null}
        </header>

        <div className="grid gap-8 px-8 py-6 md:grid-cols-[1.35fr_1fr]">
          <div className="space-y-6">
            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Profile</h3>
              <p className="mt-2 text-[12px] leading-relaxed text-[#374151]">{state.profile.bio}</p>
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Shipped projects</h3>
              {state.projects.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-[#6b7280]">Projects appear here as soon as you submit proof-of-work.</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {state.projects.map((project) => {
                    const brief = PROJECT_BRIEFS.find((entry) => entry.id === project.briefId);
                    return (
                      <li key={project.id}>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-[12.5px] font-semibold">{brief?.title ?? project.briefId}</p>
                          <span className="font-mono text-[9.5px] text-[#6b7280]">{new Date(project.submittedAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#4b5563]">{project.notes || brief?.brief}</p>
                        <p className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-[9.5px]">
                          <a href={project.repoUrl} className="text-[#0f766e] hover:underline">{project.repoUrl.replace('https://', '')}</a>
                          {project.demoUrl ? <a href={project.demoUrl} className="text-[#0f766e] hover:underline">demo</a> : null}
                          {brief ? <span className="text-[#6b7280]">{brief.skills.map(skillName).join(' · ')}</span> : null}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Sprints & milestones</h3>
              {milestones.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-[#6b7280]">Close a roadmap milestone to add verified sprint evidence.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {milestones.map((milestone) => (
                    <li key={milestone.id} className="flex gap-2 text-[11.5px] text-[#374151]">
                      <span className="font-mono text-[9.5px] text-[#9ca3af]">S{milestone.sprint}</span>
                      <span className="font-medium">{milestone.title}</span>
                      <span className="text-[#6b7280]">— {milestone.evidence}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {participations.length > 0 ? (
              <section>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Programs & competitions</h3>
                <ul className="mt-2 space-y-1">
                  {participations.map((opportunity) => (
                    <li key={opportunity.id} className="text-[11.5px] text-[#374151]">
                      <span className="font-medium">{opportunity.title}</span> <span className="text-[#6b7280]">· {opportunity.org}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <div className="space-y-6">
            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Verified skills</h3>
              {skills.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-[#6b7280]">No verified skills yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {skills.map(([skillId, level]) => (
                    <li key={skillId}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#374151]">{skillName(skillId)}</span>
                        <span className="font-mono text-[9.5px] text-[#6b7280]">{level}</span>
                      </div>
                      <div className="mt-0.5 h-[3px] w-full rounded-full bg-black/10">
                        <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${level}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Target role</h3>
              <p className="mt-1.5 text-[12px] font-medium">{role ? role.name : 'Not selected'}</p>
              {role ? <p className="mt-1 text-[11px] leading-relaxed text-[#4b5563]">{role.summary}</p> : null}
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0f766e]">Learning log</h3>
              <p className="mt-1.5 text-[11.5px] text-[#374151]">
                {state.completedLessons.length} verified micro-lessons · {state.completedMilestones.length} sprints closed · {state.applications.length} applications
              </p>
            </section>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 px-8 py-3 font-mono text-[9px] uppercase tracking-[0.12em] text-[#9ca3af]">
          <span>Generated by CareerOS · live from verified evidence</span>
          <span>checksum {state.integrity.checksum}</span>
        </footer>
      </article>

      <p className="no-print text-center font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
        tip · every change in any module updates this document instantly
      </p>

      <div className="no-print flex justify-center">
        <Link to="/identity" className="inline-flex items-center gap-1 text-[11.5px] text-zinc-500 hover:text-zinc-300">
          <Icon name="arrow-right" size={12} className="rotate-180" /> back to professional identity
        </Link>
      </div>
      <div className="no-print flex justify-center">
        <Pill tone="neutral">resume regenerates automatically · no export step required</Pill>
      </div>
    </div>
  );
}

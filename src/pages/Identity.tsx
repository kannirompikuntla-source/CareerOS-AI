import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCareer } from '../store/CareerStore';
import { getRole, skillName } from '../data/roles';
import { getRoadmap } from '../data/roadmap';
import { PROJECT_BRIEFS } from '../data/projects';
import { maskEmail, maskPhone, validateUrl } from '../lib/security';
import { Button, ButtonLink, Card, Pill, ProgressBar, SectionHeading, Stat, Toggle } from '../components/ui';
import { Icon } from '../components/icons';
import type { StudentProfile } from '../types';

const fields: Array<{ key: keyof StudentProfile; label: string; placeholder: string; type?: string }> = [
  { key: 'name', label: 'Full name', placeholder: 'Your name' },
  { key: 'headline', label: 'Headline', placeholder: 'Final-year CSE student · building AI products' },
  { key: 'email', label: 'Email', placeholder: 'you@university.edu', type: 'email' },
  { key: 'phone', label: 'Phone', placeholder: '+91 98450 12345', type: 'tel' },
  { key: 'location', label: 'Location', placeholder: 'Hyderabad, India' },
  { key: 'github', label: 'GitHub profile', placeholder: 'https://github.com/you' },
  { key: 'linkedin', label: 'LinkedIn profile', placeholder: 'https://linkedin.com/in/you' },
];

export function Identity() {
  const { state, readiness, updateProfile, togglePrivacy } = useCareer();
  const role = getRole(state.targetRoleId);
  const [draft, setDraft] = useState<StudentProfile>(state.profile);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(state.profile);
  }, [state.profile]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(state.profile);
  const contactEmail = state.privacyMode ? maskEmail(state.profile.email) : state.profile.email;
  const contactPhone = state.privacyMode ? maskPhone(state.profile.phone) : state.profile.phone;
  const milestones = getRoadmap(state.targetRoleId).filter((milestone) => state.completedMilestones.includes(milestone.id));
  const topSkills = Object.entries(state.verifiedSkills)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const save = () => {
    updateProfile(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/resume`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="06 · Professional identity · how do I present myself?"
        title="A resume that writes itself"
        description="Your public profile and resume compile live from verified skills, shipped projects and closed milestones. No copy-paste, no stale versions — and a privacy switch for when you share the link."
        actions={
          <>
            <ButtonLink to="/resume" variant="secondary" icon="file-text">
              Open resume
            </ButtonLink>
            <ButtonLink to="/resume" icon="printer">
              Print / export
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Identity score" value={`${readiness.components.identity}%`} hint="8% of readiness, built from real evidence" icon="user" />
        <Stat label="Verified skills" value={Object.keys(state.verifiedSkills).length} hint="Each one is proven, not claimed" icon="shield-check" tone="violet" />
        <Stat label="Portfolio items" value={state.projects.length} hint="Repos and live demos, auto-linked" icon="layers" tone="blue" />
        <Stat label="PII protection" value={state.privacyMode ? 'Masked' : 'Visible'} hint="Public Privacy Mode toggle" icon="eye-off" tone={state.privacyMode ? 'brand' : 'amber'} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.05fr]">
        <Card>
          <div className="flex items-center justify-between">
            <p className="label-mono">Profile source of truth</p>
            <span className="font-mono text-[10px] text-zinc-600">{dirty ? 'unsaved changes' : 'synced'}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className={field.key === 'headline' ? 'sm:col-span-2' : ''}>
                <label htmlFor={`profile-${field.key}`} className="mb-1 block text-[11px] text-zinc-400">
                  {field.label}
                </label>
                <input
                  id={`profile-${field.key}`}
                  type={field.type ?? 'text'}
                  value={draft[field.key]}
                  placeholder={field.placeholder}
                  onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2 text-[12.5px] text-zinc-100 placeholder:text-zinc-600 focus:border-brand-500/50 focus:outline-none"
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label htmlFor="profile-bio" className="mb-1 block text-[11px] text-zinc-400">
                Bio
              </label>
              <textarea
                id="profile-bio"
                value={draft.bio}
                rows={3}
                maxLength={800}
                onChange={(event) => setDraft({ ...draft, bio: event.target.value })}
                className="w-full resize-none rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2 text-[12.5px] text-zinc-100 placeholder:text-zinc-600 focus:border-brand-500/50 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] text-zinc-600">all fields sanitised · markup stripped on save</p>
            <Button size="sm" onClick={save} disabled={!dirty} icon={saved ? 'check' : undefined}>
              {saved ? 'Saved' : 'Save profile'}
            </Button>
          </div>

          <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
            <div className="flex items-center gap-2">
              <Icon name="eye-off" size={14} className="text-brand-300" />
              <p className="text-[12.5px] font-medium text-white">Public Privacy Mode (Mask PII)</p>
            </div>
            <div className="mt-2.5">
              <Toggle
                checked={state.privacyMode}
                onChange={() => togglePrivacy()}
                label={state.privacyMode ? 'Email and phone are masked' : 'Email and phone are visible'}
                description={`Preview · ${contactEmail} · ${contactPhone}`}
              />
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="grid-bg relative border-b border-white/[0.07] p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 font-mono text-xl font-semibold text-ink-950">
                {(state.profile.name || 'C').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{state.profile.name || 'Your name'}</h2>
                  <Pill tone="brand">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> public profile
                  </Pill>
                </div>
                <p className="text-[12.5px] text-zinc-400">{state.profile.headline || 'Add a headline'}</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[10.5px] text-zinc-500">
                  <Icon name="pin" size={11} /> {state.profile.location || 'Location not set'}
                </p>
              </div>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-zinc-400">{state.profile.bio}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-ink-950/60 px-2 py-1 font-mono text-[10.5px] text-zinc-400">
                <Icon name="mail" size={11} /> {contactEmail}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-ink-950/60 px-2 py-1 font-mono text-[10.5px] text-zinc-400">
                <Icon name="phone" size={11} /> {contactPhone}
              </span>
              {validateUrl(state.profile.github).valid ? (
                <a href={validateUrl(state.profile.github).url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-ink-950/60 px-2 py-1 font-mono text-[10.5px] text-zinc-300 hover:border-brand-400/40">
                  <Icon name="github" size={11} /> github
                </a>
              ) : null}
              {validateUrl(state.profile.linkedin).valid ? (
                <a href={validateUrl(state.profile.linkedin).url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-ink-950/60 px-2 py-1 font-mono text-[10.5px] text-zinc-300 hover:border-brand-400/40">
                  <Icon name="linkedin" size={11} /> linkedin
                </a>
              ) : null}
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <div className="flex items-center justify-between">
                <p className="label-mono">Target · {role ? role.shortName : 'no role'}</p>
                <span className="font-mono text-[10.5px] text-zinc-500">{readiness.overall}% ready</span>
              </div>
              <ProgressBar value={readiness.overall} className="mt-1.5" />
            </div>

            <div>
              <p className="label-mono mb-2">Verified skills</p>
              {topSkills.length === 0 ? (
                <p className="text-[11.5px] text-zinc-500">Verify a lesson or ship a project to populate this section.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {topSkills.map(([skillId, level]) => (
                    <span key={skillId} className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/[0.08] px-2 py-0.5 text-[10.5px] text-brand-200">
                      {skillName(skillId)}
                      <span className="font-mono text-[9px] text-brand-300/70">{level}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="label-mono mb-2">Shipped projects</p>
              {state.projects.length === 0 ? (
                <p className="text-[11.5px] text-zinc-500">No projects yet — the portfolio section stays hidden until you ship.</p>
              ) : (
                <ul className="space-y-1.5">
                  {state.projects.map((project) => (
                    <li key={project.id} className="flex items-center gap-2 text-[11.5px] text-zinc-300">
                      <Icon name="layers" size={11} className="text-violet-glow" />
                      <span className="flex-1 truncate">{PROJECT_BRIEFS.find((brief) => brief.id === project.briefId)?.title}</span>
                      <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-brand-300">
                        <Icon name="github" size={12} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="label-mono mb-2">Completed milestones</p>
              {milestones.length === 0 ? (
                <p className="text-[11.5px] text-zinc-500">No sprints closed yet.</p>
              ) : (
                <ul className="space-y-1">
                  {milestones.map((milestone) => (
                    <li key={milestone.id} className="flex items-center gap-2 text-[11.5px] text-zinc-400">
                      <Icon name="check" size={11} className="text-brand-400" /> {milestone.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
              <Button size="sm" variant="secondary" icon={copied ? 'check' : 'link'} onClick={copyLink}>
                {copied ? 'Link copied' : 'Copy public link'}
              </Button>
              <Link to="/resume" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-300 hover:text-brand-200">
                Preview resume <Icon name="arrow-right" size={12} />
              </Link>
              <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-600">
                {state.privacyMode ? 'pii masked' : 'pii visible'}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

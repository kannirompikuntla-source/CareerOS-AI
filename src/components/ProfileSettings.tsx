import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth, DEFAULT_PREFERENCES, type CareerPreferences } from '../auth/AuthContext';
import { useCareer } from '../store/CareerStore';
import { getRole, ROLES } from '../data/roles';
import { cn } from '../lib/cn';
import { Icon } from './icons';
import { Button, Modal, Pill, Toggle, buttonClass } from './ui';

const inputClass =
  'w-full rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2 text-[12.5px] text-zinc-100 placeholder:text-zinc-500 focus:border-brand-500/60 focus:outline-none';

const workModes: Array<{ id: CareerPreferences['workMode']; label: string }> = [
  { id: 'any', label: 'Open to any' },
  { id: 'remote', label: 'Remote' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'onsite', label: 'On-site' },
];

interface FormState {
  name: string;
  university: string;
  degree: string;
  gradYear: string;
  targetRole: string;
  headline: string;
  location: string;
  bio: string;
  interests: string;
  workMode: CareerPreferences['workMode'];
  preferredLocations: string;
  minSalary: string;
  openToRelocate: boolean;
}

const toForm = (values: {
  name: string;
  university: string;
  degree: string;
  gradYear: number | null;
  targetRole: string | null;
  headline: string;
  location: string;
  bio: string;
  preferences: CareerPreferences;
}): FormState => ({
  name: values.name,
  university: values.university,
  degree: values.degree,
  gradYear: values.gradYear ? String(values.gradYear) : '',
  targetRole: values.targetRole ?? '',
  headline: values.headline,
  location: values.location,
  bio: values.bio,
  interests: values.preferences.interests.join(', '),
  workMode: values.preferences.workMode,
  preferredLocations: values.preferences.preferredLocations,
  minSalary: values.preferences.minSalary ? String(values.preferences.minSalary) : '',
  openToRelocate: values.preferences.openToRelocate,
});

export function ProfileSettings() {
  const { enabled, user, updateProfile } = useAuth();
  const { state, selectRole, updateProfile: updateLocalProfile } = useCareer();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const source = useMemo(
    () =>
      enabled && user
        ? {
            name: user.name,
            university: user.university ?? '',
            degree: user.degree ?? '',
            gradYear: user.gradYear,
            targetRole: user.targetRole,
            headline: user.headline ?? '',
            location: user.location ?? '',
            bio: user.bio ?? '',
            preferences: user.preferences ?? DEFAULT_PREFERENCES,
          }
        : {
            name: state.profile.name,
            university: '',
            degree: '',
            gradYear: null,
            targetRole: state.targetRoleId,
            headline: state.profile.headline,
            location: state.profile.location,
            bio: state.profile.bio,
            preferences: DEFAULT_PREFERENCES,
          },
    [enabled, user, state.profile, state.targetRoleId],
  );

  useEffect(() => {
    if (open) setForm(toForm(source));
  }, [open, source]);

  const role = getRole(state.targetRoleId);
  const prefs = source.preferences;
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((previous) => (previous ? { ...previous, [key]: value } : previous));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setError(null);
    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setSaving(true);
    const preferences: CareerPreferences = {
      interests: form.interests
        .split(',')
        .map((interest) => interest.trim())
        .filter(Boolean)
        .slice(0, 12),
      workMode: form.workMode,
      preferredLocations: form.preferredLocations.trim(),
      minSalary: form.minSalary ? Number(form.minSalary) : null,
      openToRelocate: form.openToRelocate,
    };
    try {
      if (enabled && user) {
        await updateProfile({
          name: form.name.trim(),
          university: form.university.trim(),
          degree: form.degree.trim(),
          gradYear: form.gradYear ? Number(form.gradYear) : null,
          targetRole: form.targetRole || null,
          headline: form.headline.trim(),
          location: form.location.trim(),
          bio: form.bio.trim(),
          preferences,
        });
      } else {
        updateLocalProfile({
          name: form.name.trim(),
          headline: form.headline.trim(),
          location: form.location.trim(),
          bio: form.bio.trim(),
        });
      }
      if (form.targetRole && form.targetRole !== state.targetRoleId) selectRole(form.targetRole);
      setOpen(false);
    } catch {
      setError('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel p-5" aria-labelledby="profile-settings-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Student profile</p>
          <h2 id="profile-settings-heading" className="mt-1.5 text-lg font-semibold text-white">
            {source.name || 'Add your details'}
          </h2>
          <p className="mt-1 text-[12.5px] text-zinc-300">
            {[source.degree, source.university, source.gradYear ? `Class of ${source.gradYear}` : '']
              .filter(Boolean)
              .join(' · ') || 'University, degree and graduation year are not set yet.'}
          </p>
        </div>
        <Button variant="secondary" size="sm" icon="user" onClick={() => setOpen(true)}>
          Edit profile
        </Button>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <dt className="label-mono">Career path</dt>
          <dd className="mt-1 text-[12.5px] text-zinc-200">{role ? role.name : 'Not selected'}</dd>
          {role ? <dd className="mt-0.5 text-[11px] text-zinc-400">{role.tagline}</dd> : null}
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <dt className="label-mono">Work preference</dt>
          <dd className="mt-1 text-[12.5px] text-zinc-200">
            {workModes.find((mode) => mode.id === prefs.workMode)?.label ?? 'Open to any'}
            {prefs.minSalary ? ` · ₹${prefs.minSalary.toLocaleString('en-IN')}+` : ''}
          </dd>
          <dd className="mt-0.5 text-[11px] text-zinc-400">
            {prefs.openToRelocate ? 'Willing to relocate' : 'Prefers current region'}
          </dd>
        </div>
      </dl>

      {prefs.interests.length > 0 || prefs.preferredLocations ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {prefs.interests.map((interest) => (
            <Pill key={interest} tone="brand">
              {interest}
            </Pill>
          ))}
          {prefs.preferredLocations ? <Pill tone="neutral">{prefs.preferredLocations}</Pill> : null}
        </div>
      ) : (
        <p className="mt-3 text-[11.5px] text-zinc-400">
          Add interests and preferred locations so your agent can tailor opportunities.
        </p>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit profile & career preferences"
        subtitle={enabled ? 'Saved to your student account and synced across devices.' : 'Saved locally in this browser.'}
        width="max-w-2xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
              {enabled ? `role · ${user?.role ?? 'student'}` : 'local mode'}
            </p>
            <div className="flex gap-2">
              <button type="button" className={buttonClass('secondary', 'sm')} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="profile-form" disabled={saving} className={buttonClass('primary', 'sm')} aria-busy={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        }
      >
        {form ? (
          <form id="profile-form" onSubmit={submit} className="space-y-4" aria-label="Profile and career preferences">
            {error ? (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
                {error}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ps-name" className="mb-1 block text-[11.5px] text-zinc-300">
                  Full name
                </label>
                <input id="ps-name" value={form.name} onChange={(event) => update('name', event.target.value)} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="ps-headline" className="mb-1 block text-[11.5px] text-zinc-300">
                  Headline
                </label>
                <input
                  id="ps-headline"
                  value={form.headline}
                  onChange={(event) => update('headline', event.target.value)}
                  className={inputClass}
                  placeholder="Final-year CSE student · building AI products"
                />
              </div>
              <div>
                <label htmlFor="ps-university" className="mb-1 block text-[11.5px] text-zinc-300">
                  University or college
                </label>
                <input id="ps-university" value={form.university} onChange={(event) => update('university', event.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="ps-degree" className="mb-1 block text-[11.5px] text-zinc-300">
                  Degree / branch
                </label>
                <input id="ps-degree" value={form.degree} onChange={(event) => update('degree', event.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="ps-year" className="mb-1 block text-[11.5px] text-zinc-300">
                  Graduation year
                </label>
                <input
                  id="ps-year"
                  type="number"
                  min={2000}
                  max={2100}
                  value={form.gradYear}
                  onChange={(event) => update('gradYear', event.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ps-location" className="mb-1 block text-[11.5px] text-zinc-300">
                  Location
                </label>
                <input id="ps-location" value={form.location} onChange={(event) => update('location', event.target.value)} className={inputClass} />
              </div>
            </div>

            <div>
              <label htmlFor="ps-bio" className="mb-1 block text-[11.5px] text-zinc-300">
                Bio
              </label>
              <textarea id="ps-bio" rows={2} value={form.bio} onChange={(event) => update('bio', event.target.value)} className={cn(inputClass, 'resize-none')} />
            </div>

            <fieldset className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <legend className="px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">Career path preferences</legend>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ps-target" className="mb-1 block text-[11.5px] text-zinc-300">
                    Target career path
                  </label>
                  <select id="ps-target" value={form.targetRole} onChange={(event) => update('targetRole', event.target.value)} className={inputClass}>
                    <option value="">Not sure yet</option>
                    {ROLES.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ps-work-mode" className="mb-1 block text-[11.5px] text-zinc-300">
                    Preferred work mode
                  </label>
                  <select
                    id="ps-work-mode"
                    value={form.workMode}
                    onChange={(event) => update('workMode', event.target.value as CareerPreferences['workMode'])}
                    className={inputClass}
                  >
                    {workModes.map((mode) => (
                      <option key={mode.id} value={mode.id}>
                        {mode.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ps-interests" className="mb-1 block text-[11.5px] text-zinc-300">
                    Interests (comma separated)
                  </label>
                  <input
                    id="ps-interests"
                    value={form.interests}
                    onChange={(event) => update('interests', event.target.value)}
                    className={inputClass}
                    placeholder="AI agents, RAG, product design"
                  />
                </div>
                <div>
                  <label htmlFor="ps-locations" className="mb-1 block text-[11.5px] text-zinc-300">
                    Preferred locations
                  </label>
                  <input
                    id="ps-locations"
                    value={form.preferredLocations}
                    onChange={(event) => update('preferredLocations', event.target.value)}
                    className={inputClass}
                    placeholder="Hyderabad, Bengaluru, Remote"
                  />
                </div>
                <div>
                  <label htmlFor="ps-salary" className="mb-1 block text-[11.5px] text-zinc-300">
                    Minimum salary expectation (₹ / year)
                  </label>
                  <input
                    id="ps-salary"
                    type="number"
                    min={0}
                    step={10000}
                    value={form.minSalary}
                    onChange={(event) => update('minSalary', event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex items-end pb-1">
                  <Toggle
                    checked={form.openToRelocate}
                    onChange={(value) => update('openToRelocate', value)}
                    label="Open to relocating"
                    description="Show opportunities outside my current city."
                  />
                </div>
              </div>
            </fieldset>
          </form>
        ) : null}
      </Modal>
    </section>
  );
}

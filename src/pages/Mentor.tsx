import { useEffect, useMemo, useState } from 'react';
import { useAuth, type AuthUser } from '../auth/AuthContext';
import { getRole } from '../data/roles';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { SectionHeading, Stat } from '../components/ui';

const inputClass =
  'w-full rounded-lg border border-white/10 bg-ink-950/70 px-3 py-2 text-[12.5px] text-zinc-100 placeholder:text-zinc-500 focus:border-brand-500/60 focus:outline-none sm:max-w-xs';

export function Mentor() {
  const { enabled } = useAuth();
  const [students, setStudents] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/mentor/students', { credentials: 'include' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? 'Could not load students.');
        if (!cancelled) setStudents(data.students as AuthUser[]);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load students.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return students;
    return students.filter((student) =>
      [student.name, student.email, student.university, student.degree, student.targetRole]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [students, query]);

  const universities = new Set(students.map((student) => student.university).filter(Boolean)).size;
  const withTarget = students.filter((student) => student.targetRole).length;

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Mentor console"
        title="Students you support"
        description="Read-only view of student registrations and career-path choices. Roles and backups stay in the administrator console."
      />

      {error ? (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Students" value={students.length} hint="Registered accounts with the student role" icon="user" />
        <Stat label="Universities" value={universities} hint="Distinct institutions represented" icon="book" tone="blue" />
        <Stat label="Paths chosen" value={withTarget} hint="Students with a target career path" icon="target" tone="violet" />
      </div>

      <section className="panel overflow-hidden" aria-labelledby="mentor-students-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
          <h2 id="mentor-students-heading" className="text-[14px] font-semibold text-white">
            Student roster
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="mentor-search" className="sr-only">
              Search students
            </label>
            <input
              id="mentor-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, university, path…"
              className={inputClass}
            />
          </div>
        </div>

        {loading ? (
          <p className="p-5 text-[12.5px] text-zinc-400" role="status">
            Loading students…
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[12.5px]">
              <caption className="sr-only">Registered students and their career paths</caption>
              <thead className="bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                <tr>
                  <th scope="col" className="px-5 py-2.5">Student</th>
                  <th scope="col" className="px-3 py-2.5">University</th>
                  <th scope="col" className="px-3 py-2.5">Degree</th>
                  <th scope="col" className="px-3 py-2.5">Graduates</th>
                  <th scope="col" className="px-5 py-2.5">Target path</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <tr key={student.id} className="border-t border-white/[0.05]">
                    <td className="px-5 py-3">
                      <p className="font-medium text-zinc-100">{student.name}</p>
                      <p className="text-[11px] text-zinc-400">{student.email ?? 'No email'}</p>
                    </td>
                    <td className="px-3 py-3 text-zinc-300">{student.university ?? '—'}</td>
                    <td className="px-3 py-3 text-zinc-300">{student.degree ?? '—'}</td>
                    <td className="px-3 py-3 font-mono text-zinc-300">{student.gradYear ?? '—'}</td>
                    <td className="px-5 py-3 text-zinc-300">{getRole(student.targetRole)?.name ?? 'Exploring'}</td>
                  </tr>
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-zinc-400">
                      {students.length === 0 ? 'No students have registered yet.' : 'No students match your search.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className={cn('flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400')}>
        <Icon name="lock" size={11} />
        Read-only · mentor role
      </p>
    </div>
  );
}

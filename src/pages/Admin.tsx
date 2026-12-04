import { useCallback, useEffect, useState } from 'react';
import { useAuth, type AuthUser, type Role } from '../auth/AuthContext';
import { cn } from '../lib/cn';
import { Icon } from '../components/icons';
import { Button, Pill, SectionHeading, Stat, buttonClass } from '../components/ui';

interface AdminUser extends AuthUser {
  createdAt?: string;
}

interface Counts {
  total: number;
  students: number;
  mentors: number;
  admins: number;
}

interface BackupSummary {
  id: string;
  createdAt: string;
  kind: 'scheduled' | 'manual';
  userCount: number;
  createdBy: string | null;
}

const roles: Role[] = ['student', 'mentor', 'admin'];

const roleTone: Record<Role, 'brand' | 'violet' | 'amber'> = {
  student: 'brand',
  mentor: 'violet',
  admin: 'amber',
};

export function Admin() {
  const { enabled, user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [counts, setCounts] = useState<Counts>({ total: 0, students: 0, mentors: 0, admins: 0 });
  const [backups, setBackups] = useState<BackupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [usersResponse, backupsResponse] = await Promise.all([
        fetch('/api/admin/users', { credentials: 'include' }),
        fetch('/api/admin/backups', { credentials: 'include' }),
      ]);
      const usersData = await usersResponse.json();
      if (!usersResponse.ok) throw new Error(usersData.error ?? 'Could not load users.');
      const backupData = await backupsResponse.json();
      if (!backupsResponse.ok) throw new Error(backupData.error ?? 'Could not load backups.');
      setUsers(usersData.users as AdminUser[]);
      setCounts(usersData.counts as Counts);
      setBackups(backupData.backups as BackupSummary[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the admin console.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeRole = async (target: AdminUser, role: Role) => {
    setBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/users/${target.id}/role`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not update the role.');
      setUsers((previous) => previous.map((entry) => (entry.id === target.id ? (data.user as AdminUser) : entry)));
      setNotice(`${target.name} is now ${role}.`);
      void load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the role.');
    } finally {
      setBusyId(null);
    }
  };

  const runBackup = async () => {
    setBackingUp(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/backups/run', { method: 'POST', credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Backup failed.');
      setNotice(`Backup captured ${data.backup.userCount} accounts.`);
      void load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Backup failed.');
    } finally {
      setBackingUp(false);
    }
  };

  const latest = backups[0];

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Administration"
        title="People, roles and backups"
        description="Manage who can access CareerOS and keep student registration data recoverable. Roles take effect on the user's next request."
        actions={
          <Button variant="secondary" size="sm" icon="refresh" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      {!enabled ? (
        <div className="panel p-5 text-[13px] text-zinc-300">
          The admin console needs the authentication backend. Sign in with a server-backed account to manage roles.
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg border border-brand-500/30 bg-brand-500/10 px-3 py-2 text-[12.5px] text-brand-100">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Accounts" value={counts.total} hint="Registered students, mentors and admins" icon="user" />
        <Stat label="Students" value={counts.students} hint="Default role on registration" icon="book" tone="blue" />
        <Stat label="Mentors" value={counts.mentors} hint="Can review student registrations" icon="user" tone="violet" />
        <Stat label="Administrators" value={counts.admins} hint="Full role and backup access" icon="shield-check" tone="amber" />
      </div>

      <section className="panel overflow-hidden" aria-labelledby="admin-users-heading">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <h2 id="admin-users-heading" className="text-[14px] font-semibold text-white">
            User accounts
          </h2>
          <span className="font-mono text-[10.5px] text-zinc-400">{users.length} shown</span>
        </div>
        {loading ? (
          <p className="p-5 text-[12.5px] text-zinc-400" role="status">
            Loading accounts…
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[12.5px]">
              <caption className="sr-only">Registered accounts and their roles</caption>
              <thead className="bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-400">
                <tr>
                  <th scope="col" className="px-5 py-2.5">Student</th>
                  <th scope="col" className="px-3 py-2.5">University</th>
                  <th scope="col" className="px-3 py-2.5">Target path</th>
                  <th scope="col" className="px-3 py-2.5">Role</th>
                  <th scope="col" className="px-5 py-2.5">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((entry) => (
                  <tr key={entry.id} className="border-t border-white/[0.05]">
                    <td className="px-5 py-3">
                      <p className="font-medium text-zinc-100">
                        {entry.name}
                        {entry.id === user?.id ? <span className="ml-1.5 text-[10.5px] text-zinc-400">(you)</span> : null}
                      </p>
                      <p className="text-[11px] text-zinc-400">{entry.email ?? 'No email'}</p>
                    </td>
                    <td className="px-3 py-3 text-zinc-300">{entry.university ?? '—'}</td>
                    <td className="px-3 py-3 text-zinc-300">{entry.targetRole ?? 'Not set'}</td>
                    <td className="px-3 py-3">
                      <label className="sr-only" htmlFor={`role-${entry.id}`}>
                        Role for {entry.name}
                      </label>
                      <select
                        id={`role-${entry.id}`}
                        value={entry.role}
                        disabled={busyId === entry.id}
                        onChange={(event) => void changeRole(entry, event.target.value as Role)}
                        className={cn(
                          'h-8 rounded-lg border border-white/10 bg-ink-950/70 px-2 text-[12px] text-zinc-100 focus:border-brand-500/60 focus:outline-none',
                        )}
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-zinc-400">
                      No accounts yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel p-5" aria-labelledby="admin-backups-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-mono">Automated backups</p>
            <h2 id="admin-backups-heading" className="mt-1.5 text-lg font-semibold text-white">
              Student registration data
            </h2>
            <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-zinc-300">
              A daily snapshot of every account (profile, role and preferences) is written to the managed database and kept for
              30 days. Snapshots also run on server start when the last one is older than 24 hours.
            </p>
          </div>
          <Button variant="primary" size="sm" icon="layers" onClick={() => void runBackup()} disabled={backingUp || !enabled}>
            {backingUp ? 'Backing up…' : 'Run backup now'}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Pill tone={latest ? 'brand' : 'amber'}>{latest ? 'Backups healthy' : 'No backup yet'}</Pill>
          {latest ? (
            <span className="text-[11.5px] text-zinc-300">
              Last snapshot {new Date(latest.createdAt).toLocaleString()} · {latest.userCount} accounts · {latest.kind}
            </span>
          ) : (
            <span className="text-[11.5px] text-zinc-300">The scheduler will create the first snapshot automatically.</span>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[12.5px]">
            <caption className="sr-only">Recent registration data backups</caption>
            <thead className="bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-400">
              <tr>
                <th scope="col" className="px-3 py-2">Created</th>
                <th scope="col" className="px-3 py-2">Type</th>
                <th scope="col" className="px-3 py-2">Accounts</th>
                <th scope="col" className="px-3 py-2">Download</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((backup) => (
                <tr key={backup.id} className="border-t border-white/[0.05]">
                  <td className="px-3 py-2.5 text-zinc-200">{new Date(backup.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    <Pill tone={backup.kind === 'manual' ? 'blue' : 'neutral'}>{backup.kind}</Pill>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-zinc-300">{backup.userCount}</td>
                  <td className="px-3 py-2.5">
                    <a
                      href={`/api/admin/backups/${backup.id}/download`}
                      className={cn(buttonClass('ghost', 'sm'), 'h-7 px-2')}
                      download
                    >
                      <Icon name="arrow-up-right" size={12} /> JSON
                    </a>
                  </td>
                </tr>
              ))}
              {backups.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-5 text-center text-zinc-400">
                    No backups recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-zinc-400">
          Tip: download a JSON snapshot periodically and store it outside Manus for disaster recovery.
        </p>
      </section>
    </div>
  );
}

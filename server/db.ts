import { randomUUID } from 'node:crypto';
import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import { config } from './config.js';

export type Role = 'student' | 'mentor' | 'admin';

export interface CareerPreferences {
  interests: string[];
  workMode: 'remote' | 'hybrid' | 'onsite' | 'any';
  preferredLocations: string;
  minSalary: number | null;
  openToRelocate: boolean;
}

export const DEFAULT_PREFERENCES: CareerPreferences = {
  interests: [],
  workMode: 'any',
  preferredLocations: '',
  minSalary: null,
  openToRelocate: false,
};

export interface StudentUser {
  id: string;
  openId: string;
  provider: 'manus' | 'google';
  role: Role;
  email: string | null;
  name: string;
  avatarUrl: string | null;
  university: string | null;
  degree: string | null;
  gradYear: number | null;
  targetRole: string | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
  preferences: CareerPreferences;
  createdAt: string;
  updatedAt: string;
}

interface UserRow extends RowDataPacket {
  id: string;
  open_id: string;
  provider: string;
  role: string;
  email: string | null;
  name: string;
  avatar_url: string | null;
  university: string | null;
  degree: string | null;
  grad_year: number | null;
  target_role: string | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
  preferences: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface BackupRow extends RowDataPacket {
  id: string;
  created_at: Date | string;
  kind: string;
  user_count: number;
  payload: string;
  created_by: string | null;
}

let pool: Pool | null = null;

export const getPool = (): Pool => {
  if (!pool) {
    pool = mysql.createPool({
      uri: config.databaseUrl,
      waitForConnections: true,
      connectionLimit: 8,
      maxIdle: 4,
      idleTimeout: 240_000,
      enableKeepAlive: true,
      timezone: 'Z',
      ssl: config.isProduction ? { rejectUnauthorized: true } : undefined,
    });
  }
  return pool;
};

const isLostConnection = (error: unknown): boolean => {
  const code = (error as { code?: string }).code ?? '';
  return code === 'PROTOCOL_CONNECTION_LOST' || code === 'ECONNRESET' || code === 'ETIMEDOUT';
};

const query = async <T>(sql: string, values: unknown[] = []): Promise<T[]> => {
  try {
    const [rows] = await getPool().query(sql, values);
    return rows as T[];
  } catch (error) {
    if (!isLostConnection(error)) throw error;
    const [rows] = await getPool().query(sql, values);
    return rows as T[];
  }
};

const ensureColumn = async (table: string, column: string, ddl: string): Promise<void> => {
  const existing = await query<RowDataPacket[]>(
    'SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1',
    [table, column],
  );
  if (existing.length === 0) await query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
};

export const ensureSchema = async (): Promise<void> => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id CHAR(36) PRIMARY KEY,
      open_id VARCHAR(191) NOT NULL UNIQUE,
      provider VARCHAR(32) NOT NULL DEFAULT 'manus',
      role VARCHAR(16) NOT NULL DEFAULT 'student',
      email VARCHAR(255) NULL,
      name VARCHAR(120) NOT NULL DEFAULT 'Student',
      avatar_url VARCHAR(1024) NULL,
      university VARCHAR(160) NULL,
      degree VARCHAR(120) NULL,
      grad_year INT NULL,
      target_role VARCHAR(64) NULL,
      headline VARCHAR(160) NULL,
      location VARCHAR(120) NULL,
      bio TEXT NULL,
      preferences TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Additive upgrades for projects created before RBAC/profile support.
  await ensureColumn('users', 'role', "role VARCHAR(16) NOT NULL DEFAULT 'student'");
  await ensureColumn('users', 'headline', 'headline VARCHAR(160) NULL');
  await ensureColumn('users', 'location', 'location VARCHAR(120) NULL');
  await ensureColumn('users', 'bio', 'bio TEXT NULL');
  await ensureColumn('users', 'preferences', 'preferences TEXT NULL');

  await query(`
    CREATE TABLE IF NOT EXISTS user_backups (
      id CHAR(36) PRIMARY KEY,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      kind VARCHAR(16) NOT NULL DEFAULT 'scheduled',
      user_count INT NOT NULL DEFAULT 0,
      payload LONGTEXT NOT NULL,
      created_by VARCHAR(191) NULL,
      INDEX idx_user_backups_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
};

const parsePreferences = (raw: string | null): CareerPreferences => {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<CareerPreferences>;
    const workModes: CareerPreferences['workMode'][] = ['remote', 'hybrid', 'onsite', 'any'];
    return {
      interests: Array.isArray(parsed.interests)
        ? parsed.interests.filter((item): item is string => typeof item === 'string').slice(0, 12)
        : [],
      workMode: parsed.workMode && workModes.includes(parsed.workMode) ? parsed.workMode : 'any',
      preferredLocations: typeof parsed.preferredLocations === 'string' ? parsed.preferredLocations.slice(0, 200) : '',
      minSalary:
        typeof parsed.minSalary === 'number' && Number.isFinite(parsed.minSalary)
          ? Math.max(0, Math.min(10_000_000, Math.round(parsed.minSalary)))
          : null,
      openToRelocate: parsed.openToRelocate === true,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
};

const toRole = (raw: string): Role => (raw === 'admin' ? 'admin' : raw === 'mentor' ? 'mentor' : 'student');

const toUser = (row: UserRow): StudentUser => ({
  id: row.id,
  openId: row.open_id,
  provider: row.provider === 'google' ? 'google' : 'manus',
  role: toRole(row.role),
  email: row.email,
  name: row.name,
  avatarUrl: row.avatar_url,
  university: row.university,
  degree: row.degree,
  gradYear: row.grad_year,
  targetRole: row.target_role,
  headline: row.headline,
  location: row.location,
  bio: row.bio,
  preferences: parsePreferences(row.preferences),
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});

export const countUsers = async (): Promise<number> => {
  const rows = await query<RowDataPacket & { total: number }>('SELECT COUNT(*) AS total FROM users');
  return Number(rows[0]?.total ?? 0);
};

export interface IdentityInput {
  openId: string;
  provider: 'manus' | 'google';
  email: string | null;
  name: string;
  avatarUrl: string | null;
}

/** Creates the account on first sign-in, otherwise refreshes identity fields. */
export const upsertUser = async (identity: IdentityInput): Promise<StudentUser> => {
  const existing = await query<UserRow>('SELECT * FROM users WHERE open_id = ? LIMIT 1', [identity.openId]);
  if (existing.length > 0) {
    await query(
      'UPDATE users SET email = COALESCE(?, email), name = ?, avatar_url = COALESCE(?, avatar_url), provider = ? WHERE open_id = ?',
      [identity.email, identity.name, identity.avatarUrl, identity.provider, identity.openId],
    );
    const refreshed = await query<UserRow>('SELECT * FROM users WHERE open_id = ? LIMIT 1', [identity.openId]);
    const user = toUser(refreshed[0]);
    return applyRolePolicy(user);
  }

  const id = randomUUID();
  const total = await countUsers();
  const bootstrapAdmin = total === 0 && !config.adminEmailsConfigured;
  const role: Role =
    bootstrapAdmin || (identity.email && config.adminEmails.includes(identity.email.toLowerCase())) ? 'admin' : 'student';
  await query(
    'INSERT INTO users (id, open_id, provider, role, email, name, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, identity.openId, identity.provider, role, identity.email, identity.name, identity.avatarUrl],
  );
  const created = await query<UserRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return toUser(created[0]);
};

/** Emails listed in ADMIN_EMAILS are always promoted to administrator. */
const applyRolePolicy = async (user: StudentUser): Promise<StudentUser> => {
  if (user.email && config.adminEmails.includes(user.email.toLowerCase()) && user.role !== 'admin') {
    await query("UPDATE users SET role = 'admin' WHERE id = ?", [user.id]);
    return { ...user, role: 'admin' };
  }
  return user;
};

export const findUserById = async (id: string): Promise<StudentUser | null> => {
  const rows = await query<UserRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows.length > 0 ? toUser(rows[0]) : null;
};

export const findUserByOpenId = async (openId: string): Promise<StudentUser | null> => {
  const rows = await query<UserRow>('SELECT * FROM users WHERE open_id = ? LIMIT 1', [openId]);
  return rows.length > 0 ? toUser(rows[0]) : null;
};

export interface RegistrationInput {
  name: string;
  university: string;
  degree: string;
  gradYear: number | null;
  targetRole: string | null;
}

export const updateRegistration = async (id: string, input: RegistrationInput): Promise<StudentUser | null> => {
  await query(
    'UPDATE users SET name = ?, university = ?, degree = ?, grad_year = ?, target_role = ? WHERE id = ?',
    [input.name, input.university, input.degree, input.gradYear, input.targetRole, id],
  );
  return findUserById(id);
};

export interface ProfileInput {
  name: string;
  university: string;
  degree: string;
  gradYear: number | null;
  targetRole: string | null;
  headline: string;
  location: string;
  bio: string;
  preferences: CareerPreferences;
}

export const updateProfile = async (id: string, input: ProfileInput): Promise<StudentUser | null> => {
  await query(
    `UPDATE users SET name = ?, university = ?, degree = ?, grad_year = ?, target_role = ?,
       headline = ?, location = ?, bio = ?, preferences = ? WHERE id = ?`,
    [
      input.name,
      input.university,
      input.degree,
      input.gradYear,
      input.targetRole,
      input.headline,
      input.location,
      input.bio,
      JSON.stringify(input.preferences),
      id,
    ],
  );
  return findUserById(id);
};

export const listUsers = async (limit = 200): Promise<StudentUser[]> => {
  const rows = await query<UserRow>('SELECT * FROM users ORDER BY created_at DESC LIMIT ?', [Math.min(500, limit)]);
  return rows.map(toUser);
};

export const countAdmins = async (): Promise<number> => {
  const rows = await query<RowDataPacket & { total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
  return Number(rows[0]?.total ?? 0);
};

export const setUserRole = async (id: string, role: Role): Promise<StudentUser | null> => {
  await query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  return findUserById(id);
};

export interface BackupSummary {
  id: string;
  createdAt: string;
  kind: 'scheduled' | 'manual';
  userCount: number;
  createdBy: string | null;
}

const toBackupSummary = (row: BackupRow): BackupSummary => ({
  id: row.id,
  createdAt: new Date(row.created_at).toISOString(),
  kind: row.kind === 'manual' ? 'manual' : 'scheduled',
  userCount: Number(row.user_count ?? 0),
  createdBy: row.created_by,
});

export const createBackup = async (kind: 'scheduled' | 'manual', createdBy: string | null): Promise<BackupSummary> => {
  const users = await listUsers(500);
  const payload = JSON.stringify({
    exportedAt: new Date().toISOString(),
    kind,
    count: users.length,
    users,
  });
  const id = randomUUID();
  await query('INSERT INTO user_backups (id, kind, user_count, payload, created_by) VALUES (?, ?, ?, ?, ?)', [
    id,
    kind,
    users.length,
    payload,
    createdBy,
  ]);
  const rows = await query<BackupRow>('SELECT id, created_at, kind, user_count, payload, created_by FROM user_backups WHERE id = ?', [id]);
  return toBackupSummary(rows[0]);
};

export const listBackups = async (limit = 30): Promise<BackupSummary[]> => {
  const rows = await query<BackupRow>(
    'SELECT id, created_at, kind, user_count, payload, created_by FROM user_backups ORDER BY created_at DESC LIMIT ?',
    [Math.min(100, limit)],
  );
  return rows.map(toBackupSummary);
};

export const latestBackup = async (): Promise<BackupSummary | null> => {
  const rows = await query<BackupRow>(
    'SELECT id, created_at, kind, user_count, payload, created_by FROM user_backups ORDER BY created_at DESC LIMIT 1',
  );
  return rows.length > 0 ? toBackupSummary(rows[0]) : null;
};

export const getBackupPayload = async (id: string): Promise<{ payload: string; createdAt: string } | null> => {
  const rows = await query<BackupRow>('SELECT * FROM user_backups WHERE id = ? LIMIT 1', [id]);
  if (rows.length === 0) return null;
  return { payload: rows[0].payload, createdAt: new Date(rows[0].created_at).toISOString() };
};

export const pruneBackups = async (keep = 30): Promise<number> => {
  const rows = await query<RowDataPacket & { id: string }>(
    'SELECT id FROM user_backups ORDER BY created_at DESC LIMIT 18446744073709551615 OFFSET ?',
    [keep],
  );
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return 0;
  await query(`DELETE FROM user_backups WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
  return ids.length;
};

/** Single-writer advisory lock so overlapping containers never double-schedule. */
export const withBackupLock = async <T>(work: () => Promise<T>): Promise<T | null> => {
  const [lockRows] = await getPool().query<RowDataPacket[]>("SELECT GET_LOCK('careeros_backup', 5) AS acquired");
  if (Number(lockRows[0]?.acquired ?? 0) !== 1) return null;
  try {
    return await work();
  } finally {
    await query("SELECT RELEASE_LOCK('careeros_backup')");
  }
};

/**
 * Ensures the instance always has an administrator when none is configured
 * through ADMIN_EMAILS: the earliest registered account is promoted.
 * Safe to run on every start; it is a no-op once an admin exists.
 */
export const ensureBootstrapAdmin = async (): Promise<string | null> => {
  if (config.adminEmailsConfigured) return null;
  if ((await countAdmins()) > 0) return null;
  const [earliest] = await query<{ id: string; email: string | null }>(
    'SELECT id, email FROM users ORDER BY created_at ASC LIMIT 1',
  );
  if (!earliest) return null;
  await setUserRole(earliest.id, 'admin');
  return earliest.email ?? earliest.id;
};

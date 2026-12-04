import { randomUUID } from 'node:crypto';
import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import { config } from './config.js';

export interface StudentUser {
  id: string;
  openId: string;
  provider: 'manus' | 'google';
  email: string | null;
  name: string;
  avatarUrl: string | null;
  university: string | null;
  degree: string | null;
  gradYear: number | null;
  targetRole: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UserRow extends RowDataPacket {
  id: string;
  open_id: string;
  provider: string;
  email: string | null;
  name: string;
  avatar_url: string | null;
  university: string | null;
  degree: string | null;
  grad_year: number | null;
  target_role: string | null;
  created_at: Date | string;
  updated_at: Date | string;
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

export const ensureSchema = async (): Promise<void> => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id CHAR(36) PRIMARY KEY,
      open_id VARCHAR(191) NOT NULL UNIQUE,
      provider VARCHAR(32) NOT NULL DEFAULT 'manus',
      email VARCHAR(255) NULL,
      name VARCHAR(120) NOT NULL DEFAULT 'Student',
      avatar_url VARCHAR(1024) NULL,
      university VARCHAR(160) NULL,
      degree VARCHAR(120) NULL,
      grad_year INT NULL,
      target_role VARCHAR(64) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
};

const toUser = (row: UserRow): StudentUser => ({
  id: row.id,
  openId: row.open_id,
  provider: row.provider === 'google' ? 'google' : 'manus',
  email: row.email,
  name: row.name,
  avatarUrl: row.avatar_url,
  university: row.university,
  degree: row.degree,
  gradYear: row.grad_year,
  targetRole: row.target_role,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});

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
    return toUser(refreshed[0]);
  }

  const id = randomUUID();
  await query(
    'INSERT INTO users (id, open_id, provider, email, name, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    [id, identity.openId, identity.provider, identity.email, identity.name, identity.avatarUrl],
  );
  const created = await query<UserRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return toUser(created[0]);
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

import { existsSync } from 'node:fs';

try {
  // Local development: pick up .env without extra dependencies (Node 20.12+).
  if (existsSync('.env')) process.loadEnvFile('.env');
} catch {
  /* missing or malformed .env is not fatal */
}

const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3001),
  isProduction: env.NODE_ENV === 'production',
  databaseUrl: env.DATABASE_URL ?? env.DRIZZLE_DATABASE_URL ?? '',
  projectId: env.MANUS_PROJECT_ID ?? '',
  portalUrl: env.MANUS_OAUTH_PORTAL_URL ?? '',
  oauthApiUrl: env.MANUS_OAUTH_API_URL ?? '',
  jwtSecret: env.MANUS_JWT_SECRET ?? '',
  googleClientId: env.GOOGLE_CLIENT_ID ?? '',
  adminEmails: (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  adminEmailsConfigured: Boolean(env.ADMIN_EMAILS && env.ADMIN_EMAILS.trim()),
};

export const SESSION_COOKIE = 'webdev_app_session';
export const STATE_COOKIE = 'careeros_oauth_state';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
  maxAge: maxAge * 1000,
});

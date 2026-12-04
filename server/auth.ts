import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { config, SESSION_COOKIE, SESSION_TTL_SECONDS, STATE_COOKIE, cookieOptions } from './config.js';
import {
  findUserById,
  findUserByOpenId,
  upsertUser,
  type CareerPreferences,
  type StudentUser,
} from './db.js';

export interface SessionPayload {
  appId: string;
  openId: string;
  uid: string;
  exp?: number;
}

const signSession = (payload: Omit<SessionPayload, 'exp'>): string =>
  jwt.sign(payload, config.jwtSecret, { algorithm: 'HS256', expiresIn: SESSION_TTL_SECONDS });

export const setSessionCookie = (res: Response, user: StudentUser): void => {
  const token = signSession({ appId: config.projectId, openId: user.openId, uid: user.id });
  res.cookie(SESSION_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
};

export const clearSessionCookie = (res: Response): void => {
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions(0), maxAge: undefined });
};

const verifySessionToken = (token: string): SessionPayload | null => {
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as SessionPayload;
    if (!payload || payload.appId !== config.projectId || typeof payload.openId !== 'string') return null;
    return payload;
  } catch {
    return null;
  }
};

interface ManusUserInfo {
  openId: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
}

const fetchManusIdentity = async (accessToken: string): Promise<ManusUserInfo> => {
  const response = await fetch(`${config.oauthApiUrl}/webdev.v1.WebDevAuthPublicService/GetUserInfo`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  });
  if (!response.ok) throw new Error(`Manus identity lookup failed (${response.status})`);
  return (await response.json()) as ManusUserInfo;
};

const fetchManusIdentityFromJwt = async (jwtToken: string): Promise<ManusUserInfo> => {
  const response = await fetch(`${config.oauthApiUrl}/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jwtToken, projectId: config.projectId }),
  });
  if (!response.ok) throw new Error(`Manus session identity lookup failed (${response.status})`);
  return (await response.json()) as ManusUserInfo;
};

/** Resolves the signed-in student from the session cookie, including gateway-issued sessions. */
export const authenticateRequest = async (req: Request): Promise<StudentUser | null> => {
  const token = (req.cookies as Record<string, string | undefined>)[SESSION_COOKIE];
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const existing = await findUserById(payload.uid);
  if (existing) return existing;

  const byOpenId = await findUserByOpenId(payload.openId);
  if (byOpenId) return byOpenId;

  // Gateway sessions can arrive before the app has ever seen the user.
  const identity = await fetchManusIdentityFromJwt(token);
  return upsertUser({
    openId: identity.openId ?? payload.openId,
    provider: 'manus',
    email: identity.email ?? null,
    name: identity.name ?? 'Student',
    avatarUrl: identity.avatarUrl ?? null,
  });
};

const sanitizeText = (value: unknown, max: number): string =>
  typeof value === 'string'
    ? value
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001f]/g, ' ')
        .trim()
        .slice(0, max)
    : '';

export const buildManusAuthUrl = (req: Request, res: Response): string | null => {
  if (!config.portalUrl || !config.projectId || !config.jwtSecret) return null;
  const nonce = randomBytes(24).toString('base64url');
  res.cookie(STATE_COOKIE, nonce, cookieOptions(600));
  const host = req.get('x-forwarded-host') ?? req.get('host') ?? '';
  const protocol = (req.get('x-forwarded-proto') ?? 'https').split(',')[0].trim();
  const redirectUri = `${protocol}://${host}/api/auth/manus/callback`;
  const state = Buffer.from(JSON.stringify({ redirectUri, nonce })).toString('base64url');
  const params = new URLSearchParams({
    appId: config.projectId,
    redirectUri,
    state,
    responseType: 'code',
  });
  return `${config.portalUrl}/app-auth?${params.toString()}`;
};

export const handleManusCallback = async (
  req: Request,
  res: Response,
): Promise<StudentUser | null> => {
  const { code, state } = req.query as { code?: string; state?: string };
  const cookieNonce = (req.cookies as Record<string, string | undefined>)[STATE_COOKIE];
  if (!code || !state || !cookieNonce) return null;

  let parsed: { redirectUri?: string; nonce?: string };
  try {
    parsed = JSON.parse(Buffer.from(state, 'base64url').toString('utf8')) as { redirectUri?: string; nonce?: string };
  } catch {
    return null;
  }
  if (!parsed.nonce || parsed.nonce !== cookieNonce || !parsed.redirectUri) return null;
  res.clearCookie(STATE_COOKIE, { ...cookieOptions(0), maxAge: undefined });

  const exchange = await fetch(`${config.oauthApiUrl}/webdev.v1.WebDevAuthPublicService/ExchangeToken`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      clientId: config.projectId,
      grantType: 'authorization_code',
      code,
      redirectUri: parsed.redirectUri,
    }),
  });
  if (!exchange.ok) return null;
  const tokens = (await exchange.json()) as { accessToken?: string };
  if (!tokens.accessToken) return null;

  const identity = await fetchManusIdentity(tokens.accessToken);
  if (!identity.openId) return null;
  return upsertUser({
    openId: identity.openId,
    provider: 'manus',
    email: identity.email ?? null,
    name: identity.name ?? 'Student',
    avatarUrl: identity.avatarUrl ?? null,
  });
};

export interface GoogleIdentity {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
}

/** Verifies a Google Identity Services ID token against our OAuth client ID. */
export const verifyGoogleCredential = async (credential: string): Promise<GoogleIdentity | null> => {
  if (!config.googleClientId) return null;
  const client = new OAuth2Client(config.googleClientId);
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: config.googleClientId });
    const payload = ticket.getPayload();
    if (!payload?.sub) return null;
    return payload as GoogleIdentity;
  } catch {
    return null;
  }
};

export const toSafeUser = (user: StudentUser) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  university: user.university,
  degree: user.degree,
  gradYear: user.gradYear,
  targetRole: user.targetRole,
  headline: user.headline,
  location: user.location,
  bio: user.bio,
  preferences: user.preferences,
  role: user.role,
  provider: user.provider,
  registered: Boolean(user.university),
  createdAt: user.createdAt,
});

export const readRegistration = (body: unknown) => {
  const input = (body ?? {}) as Record<string, unknown>;
  const gradYearRaw = Number(input.gradYear);
  return {
    name: sanitizeText(input.name, 120),
    university: sanitizeText(input.university, 160),
    degree: sanitizeText(input.degree, 120),
    gradYear: Number.isFinite(gradYearRaw) && gradYearRaw >= 2000 && gradYearRaw <= 2100 ? Math.round(gradYearRaw) : null,
    targetRole: sanitizeText(input.targetRole, 64) || null,
  };
};

const WORK_MODES: CareerPreferences['workMode'][] = ['remote', 'hybrid', 'onsite', 'any'];

export const readProfile = (body: unknown) => {
  const input = (body ?? {}) as Record<string, unknown>;
  const preferencesRaw = (input.preferences ?? {}) as Record<string, unknown>;
  const interests = Array.isArray(preferencesRaw.interests)
    ? preferencesRaw.interests
        .filter((item): item is string => typeof item === 'string')
        .map((item) => sanitizeText(item, 40))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const workMode = WORK_MODES.includes(preferencesRaw.workMode as CareerPreferences['workMode'])
    ? (preferencesRaw.workMode as CareerPreferences['workMode'])
    : 'any';
  const salary = Number(preferencesRaw.minSalary);
  return {
    name: sanitizeText(input.name, 120),
    university: sanitizeText(input.university, 160),
    degree: sanitizeText(input.degree, 120),
    gradYear: (() => {
      const year = Number(input.gradYear);
      return Number.isFinite(year) && year >= 2000 && year <= 2100 ? Math.round(year) : null;
    })(),
    targetRole: sanitizeText(input.targetRole, 64) || null,
    headline: sanitizeText(input.headline, 160),
    location: sanitizeText(input.location, 120),
    bio: sanitizeText(input.bio, 1200),
    preferences: {
      interests,
      workMode,
      preferredLocations: sanitizeText(preferencesRaw.preferredLocations, 200),
      minSalary: Number.isFinite(salary) && salary > 0 ? Math.min(10_000_000, Math.round(salary)) : null,
      openToRelocate: preferencesRaw.openToRelocate === true,
    },
  };
};

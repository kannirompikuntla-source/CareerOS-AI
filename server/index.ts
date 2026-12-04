import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import {
  countAdmins,
  createBackup,
  ensureSchema,
  ensureBootstrapAdmin,
  findUserById,
  getBackupPayload,
  listBackups,
  listUsers,
  setUserRole,
  updateProfile,
  updateRegistration,
  type Role,
} from './db.js';
import { startBackupScheduler } from './backup.js';
import { createRateLimiter } from './rateLimit.js';
import {
  authenticateRequest,
  buildManusAuthUrl,
  clearSessionCookie,
  handleManusCallback,
  readProfile,
  readRegistration,
  setSessionCookie,
  toSafeUser,
  verifyGoogleCredential,
} from './auth.js';
import { upsertUser } from './db.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const wrap =
  (handler: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'careeros', time: new Date().toISOString() });
});

app.get(
  '/api/auth/config',
  wrap(async (_req, res) => {
    res.json({
      googleClientId: config.googleClientId || null,
      googleEnabled: Boolean(config.googleClientId),
      manusEnabled: Boolean(config.portalUrl && config.projectId && config.jwtSecret),
      projectName: 'CareerOS',
    });
  }),
);

app.get(
  '/api/auth/me',
  wrap(async (req, res) => {
    const user = await authenticateRequest(req);
    res.json({ user: user ? toSafeUser(user) : null });
  }),
);

const manusStartLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });
const signInLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

app.get('/api/auth/manus/start', manusStartLimiter, (req, res) => {
  const url = buildManusAuthUrl(req, res);
  if (!url) {
    res.status(503).json({ error: 'Manus sign-in is not configured for this environment.' });
    return;
  }
  res.redirect(url);
});

app.get(
  '/api/auth/manus/callback',
  wrap(async (req, res) => {
    try {
      const user = await handleManusCallback(req, res);
      if (!user) {
        res.redirect('/login?error=manus_failed');
        return;
      }
      setSessionCookie(res, user);
      res.redirect(user.university ? '/' : '/onboarding');
    } catch {
      res.redirect('/login?error=manus_failed');
    }
  }),
);

app.post(
  '/api/auth/google',
  signInLimiter,
  wrap(async (req, res) => {
    if (!config.googleClientId) {
      res.status(503).json({ error: 'Google sign-in is not configured yet.' });
      return;
    }
    const credential = (req.body as { credential?: unknown })?.credential;
    if (typeof credential !== 'string' || credential.length < 20 || credential.length > 8192) {
      res.status(400).json({ error: 'A valid Google credential is required.' });
      return;
    }
    const identity = await verifyGoogleCredential(credential);
    if (!identity) {
      res.status(401).json({ error: 'Google sign-in could not be verified.' });
      return;
    }
    const user = await upsertUser({
      openId: `google:${identity.sub}`,
      provider: 'google',
      email: identity.email ?? null,
      name: identity.name ?? identity.email?.split('@')[0] ?? 'Student',
      avatarUrl: identity.picture ?? null,
    });
    setSessionCookie(res, user);
    res.json({ user: toSafeUser(user), next: user.university ? '/' : '/onboarding' });
  }),
);

app.post(
  '/api/auth/register',
  wrap(async (req, res) => {
    const user = await authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in before completing registration.' });
      return;
    }
    const registration = readRegistration(req.body);
    if (registration.name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (registration.university.length < 2) {
      res.status(400).json({ error: 'Please enter your university or college.' });
      return;
    }
    const updated = await updateRegistration(user.id, registration);
    if (!updated) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toSafeUser(updated) });
  }),
);

app.get(
  '/api/users/me',
  wrap(async (req, res) => {
    const user = await authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.json({ user: toSafeUser(user) });
  }),
);

app.patch(
  '/api/users/me',
  wrap(async (req, res) => {
    const user = await authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    const profile = readProfile(req.body);
    if (profile.name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (profile.university.length < 2) {
      res.status(400).json({ error: 'Please enter your university or college.' });
      return;
    }
    const updated = await updateProfile(user.id, profile);
    if (!updated) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toSafeUser(updated) });
  }),
);

const requireRole = async (req: Request, roles: Role[]) => {
  const user = await authenticateRequest(req);
  if (!user) return { user: null, status: 401 as const, error: 'Not signed in.' };
  if (!roles.includes(user.role)) return { user: null, status: 403 as const, error: 'You do not have access to this area.' };
  return { user, status: 200 as const, error: null };
};

app.get(
  '/api/mentor/students',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['mentor', 'admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const users = await listUsers(500);
    res.json({ students: users.filter((user) => user.role === 'student').map(toSafeUser) });
  }),
);

app.get(
  '/api/admin/users',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const users = await listUsers(500);
    res.json({
      users: users.map(toSafeUser),
      counts: {
        total: users.length,
        students: users.filter((user) => user.role === 'student').length,
        mentors: users.filter((user) => user.role === 'mentor').length,
        admins: users.filter((user) => user.role === 'admin').length,
      },
    });
  }),
);

app.patch(
  '/api/admin/users/:id/role',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const role = (req.body as { role?: unknown })?.role;
    if (role !== 'student' && role !== 'mentor' && role !== 'admin') {
      res.status(400).json({ error: 'Role must be student, mentor or admin.' });
      return;
    }
    const targetId = String(req.params.id ?? '');
    const target = await findUserById(targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === access.user.id && role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own administrator access.' });
      return;
    }
    if (target.role === 'admin' && role !== 'admin' && (await countAdmins()) <= 1) {
      res.status(400).json({ error: 'At least one administrator must remain.' });
      return;
    }
    const updated = await setUserRole(target.id, role);
    res.json({ user: updated ? toSafeUser(updated) : null });
  }),
);

app.get(
  '/api/admin/backups',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const backups = await listBackups(30);
    res.json({ backups, latest: backups[0] ?? null, retentionDays: 30 });
  }),
);

app.post(
  '/api/admin/backups/run',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const backup = await createBackup('manual', access.user.email ?? access.user.id);
    res.status(201).json({ backup });
  }),
);

app.get(
  '/api/admin/backups/:id/download',
  wrap(async (req, res) => {
    const access = await requireRole(req, ['admin']);
    if (!access.user) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const backup = await getBackupPayload(String(req.params.id ?? ''));
    if (!backup) {
      res.status(404).json({ error: 'Backup not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="careeros-users-${backup.createdAt.slice(0, 10)}.json"`);
    res.send(backup.payload);
  }),
);

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) return;
  const status = Number(error?.status ?? error?.statusCode ?? 0);
  if (error?.type === 'entity.too.large' || status === 413) {
    res.status(413).json({ error: 'Request body is too large.' });
    return;
  }
  if (error?.type === 'entity.parse.failed' || status === 400) {
    res.status(400).json({ error: 'Request body could not be parsed.' });
    return;
  }
  console.error('[careeros] request failed', error?.message ?? error);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client');
app.use(express.static(distDir, { index: false, maxAge: config.isProduction ? '1h' : 0 }));
app.get(/^\/(?!api\/).*/, (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const start = async () => {
  try {
    await ensureSchema();
    console.log('[careeros] user schema ready');
    const promoted = await ensureBootstrapAdmin();
    if (promoted) console.log(`[careeros] bootstrap administrator promoted: ${promoted}`);
  } catch (error) {
    console.error('[careeros] schema preparation failed', (error as Error).message);
  }
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[careeros] api listening on :${config.port}`);
    startBackupScheduler();
  });
};

void start();

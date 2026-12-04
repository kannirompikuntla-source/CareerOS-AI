import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { ensureSchema, updateRegistration } from './db.js';
import {
  authenticateRequest,
  buildManusAuthUrl,
  clearSessionCookie,
  handleManusCallback,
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

app.get('/api/auth/manus/start', (req, res) => {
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

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[careeros] request failed', error?.message ?? error);
  if (res.headersSent) return;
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
  } catch (error) {
    console.error('[careeros] schema preparation failed', (error as Error).message);
  }
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[careeros] api listening on :${config.port}`);
  });
};

void start();

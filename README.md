# CareerOS — an AI-powered career operating system

CareerOS turns student career confusion into career clarity by connecting eight building blocks through one
reactive, checksum-verified store: **Discover → Roadmap → Learn & Upskill → Build & Showcase → Opportunities →
Professional Identity → Internships & Jobs → Your AI Career Agent**.

Powered by Google for Developers · Build with AI.

## Stack

- React 18 + TypeScript (strict) + Vite 5
- Tailwind CSS v4 (CSS-first `@theme` tokens), Inter Variable + JetBrains Mono (self-hosted via Fontsource)
- React Router 6, Vitest 2 + Testing Library + jsdom
- No backend: state persists to `localStorage` behind an integrity checksum

## Architecture

```
src/
  store/CareerStore.tsx   Central reactive store: hydration + checksum, every cross-pillar action, toasts
  lib/scoring.ts          Deterministic readiness model, skill gaps, job fit, opportunity match, next action
  lib/security.ts         sanitizeInput, validateUrl, detectPromptInjection, checksum, PII masking, state hardening
  lib/agent.ts            Guardrail → Gemini (optional) → deterministic fallback; telemetry builder
  data/                   Role archetypes, skills, lessons, roadmaps, project briefs, opportunities, jobs
  components/             App shell, sidebar, top bar, trust center, agent panel/chat, UI primitives
  pages/                  The 8 pillars + overview + printable resume
tests/
  scoring.test.ts         10 unit tests — readiness, pillar scores, memoisation, job fit
  security.test.ts        10 penetration tests — XSS, URL, injection, checksum, hydration
  ecosystem-flow.test.tsx 10 end-to-end flows — cross-pillar propagation, Trust Center sandbox
  accessibility.test.tsx  10 a11y tests — landmarks, skip link, focus trap, Escape, forms
```

Every score is **derived**, never stored: `computeReadiness(state)` is a pure function, so an action in one module
cannot leave another module stale. Results are memoised per immutable state snapshot in a `WeakMap`, so the same
snapshot is never scored twice while hypothetical "what if I switched role" comparisons stay correct.

### Efficiency

- Every route page is loaded with `React.lazy` + `Suspense`, so the eight pillars ship as independent chunks.
- Readiness, pillar scores, ranked jobs and the store context value are memoised with `useMemo`; actions are stable
  `useCallback` references so consumers re-render only when their slice changes.
- `localStorage` writes are debounced (250 ms) and coalesce bursts of typing or slider drags into one checksum +
  JSON write; the pending snapshot is flushed on tab hide, page unload and unmount.

### Accessibility (WCAG 2.1 AA)

- Skip link ("Skip to main content") targets `<main id="main-content" tabIndex={-1}>`; the shell exposes `banner`,
  `navigation` (named "Primary Navigation") and `main` landmarks, with `aria-current="page"` on the active pillar.
- Every icon-only control has an accessible name; decorative SVGs are `aria-hidden` and `focusable="false"`.
- Dialogs use `role="dialog"`, `aria-modal`, `aria-labelledby`, a Tab focus trap, Escape to close and focus restore
  to the trigger. The agent drawer applies the same contract and is `inert` while off-screen.
- Toasts and the agent conversation are polite live regions; progress bars expose `role="progressbar"` with values;
  the privacy control is a labelled `role="switch"`; every form field on the eight pages has a real `<label>`.
- Visible `focus-visible` rings on all buttons, links and inputs, and text tones raised to meet 4.5:1 contrast.

## Run

```bash
pnpm install
pnpm dev        # http://localhost:3000 (Vite + Express API on :3001)
npm test        # 49/49 Vitest tests passing
npm run build   # app + server type-check, then production bundle
npm start       # serve the production build (Express)
```

Optional: set `VITE_GEMINI_API_KEY` to let the AI Career Agent answer with Gemini 2.0 Flash. Without a key the
zero-latency deterministic engine answers from the same live telemetry.

## Student accounts

CareerOS now has real sign-in and sign-up. The React app is backed by an Express API (`server/`) and the managed
MySQL database (`users` table), and every page except `/login` requires a session. Each student's CareerOS progress
is stored under an isolated `localStorage` key (`careeros.state.v1.<userId>`).

| Flow | How it works |
| --- | --- |
| Sign in | Google button or Manus account button on `/login` |
| Sign up | "Sign up" tab, or first sign-in — the account is created on the server, then `/onboarding` collects name, university, degree, graduation year and target role |
| Session | Signed HS256 JWT in the `webdev_app_session` cookie (HttpOnly, Secure, SameSite=None), 30-day expiry, `appId` checked against the project |
| Manus login | Server-side authorization-code exchange with the Manus OAuth service; gateway-issued sessions are resolved through `GetUserInfoWithJwt` |
| Google login | Google Identity Services ID token, verified server-side with `google-auth-library` against `GOOGLE_CLIENT_ID` |

### Activating Google sign-in

### Automated security audit

`pnpm audit:security` (API must be running) mints short-lived student, mentor and admin accounts, then probes every privileged endpoint with anonymous, forged, tampered and expired sessions, injection payloads, oversized bodies and brute-force bursts. It reports pass/fail per check and cleans up after itself. Latest result: **37/37 passed** — see [SECURITY-AUDIT.md](SECURITY-AUDIT.md).

The Google button is already wired; it activates as soon as `GOOGLE_CLIENT_ID` is set in the server environment:

1. In Google Cloud Console → APIs & Services → Credentials, create an **OAuth client ID → Web application**.
2. Authorized JavaScript origins: `https://8328-i51dvos3w5mvpvmdzjw2s-40099177.sg1.manus.computer` (Preview) and the published domain.
3. Paste the Client ID into the deployment's `GOOGLE_CLIENT_ID` secret/environment variable and restart.

Until then the sign-in page shows the Google button in a clearly-labelled "setup needed" state and Manus account
login works normally.

## Roles and access control

Every account has a role stored in the `users` table; the API re-checks it on each request and the UI only shows the
areas a role can open.

| Role | Access |
| --- | --- |
| `student` | All eight pillars, dashboard profile/preferences, resume and agent |
| `mentor` | Everything a student sees, plus the read-only Mentor Console (`/mentor`) listing students, universities and chosen paths |
| `admin` | Everything above, plus Administration (`/admin`): role assignment, account overview and backup management |

Bootstrap rules: the first account created on an empty database becomes an administrator, and any email listed in the
`ADMIN_EMAILS` environment variable (comma-separated) is promoted on sign-in. Administrators cannot remove their own
admin role or demote the last remaining administrator.

## Profile and career preferences

The dashboard's **Student profile** card opens an editor for name, headline, university, degree, graduation year,
location, bio and career-path preferences: target path, work mode (remote/hybrid/on-site), interests, preferred
locations, minimum salary and relocation openness. Saving updates the account, recalibrates the CareerOS roadmap when
the target path changes, and falls back to local editing when no backend is present.

## Registration data backups

The server runs a daily snapshot job (`server/backup.ts`): every 24 hours it writes all accounts — profile, role and
preferences — into the `user_backups` table, prunes snapshots older than 30 days, and uses a MySQL advisory lock so
overlapping instances never double-run. A snapshot is also taken on startup if the last one is older than 24 hours.
Administrators can trigger a backup on demand and download any snapshot as JSON for offsite storage.

## Security model

| Control | Implementation |
| --- | --- |
| XSS sanitisation | `sanitizeInput()` on every free-text input, agent message, project note and profile field |
| URL validation | `validateUrl()` accepts only `http(s)` to real domains; blocks `javascript:`, `data:`, credentials |
| Prompt-injection shield | 7 deterministic rules run before any model call; matches are blocked and logged |
| State integrity | `generateStateChecksum()` over canonical JSON; tampered snapshots are discarded on hydration |
| PII masking | Privacy Mode masks email/phone on the public profile and printable resume |
| RBAC | Role checked server-side on every mentor/admin route; self-demotion and last-admin removal blocked |
| Backups | Daily registration snapshots with 30-day retention, advisory-lock guarded, admin-only JSON export |
| Server sessions | HS256 JWT cookie validated on every request; OAuth `state` bound to a single-use HttpOnly nonce cookie; registration input sanitised server-side |
| CSP | Strict `default-src 'self'`, `script-src 'self' https://accounts.google.com`, `frame-src https://accounts.google.com`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` |
| Response headers | `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` via `<meta>` |
| Rendering | No `dangerouslySetInnerHTML` anywhere; agent markdown is rendered as React nodes |
| Dependencies | `npm audit` reports zero high or critical advisories |

The **System Health & Security** pill in the top bar opens the live diagnostics drawer with an attack sandbox
(XSS, prompt injection, malicious URL, forged localStorage score), the automated test report and the six-pillar
quality audit (Code Quality, Security, Efficiency, Testing, Accessibility, Alignment).

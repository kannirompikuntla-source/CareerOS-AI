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
npm test        # 43/43 Vitest tests passing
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

The Google button is already wired; it activates as soon as `GOOGLE_CLIENT_ID` is set in the server environment:

1. In Google Cloud Console → APIs & Services → Credentials, create an **OAuth client ID → Web application**.
2. Authorized JavaScript origins: `https://8328-i51dvos3w5mvpvmdzjw2s-40099177.sg1.manus.computer` (Preview) and the published domain.
3. Paste the Client ID into the deployment's `GOOGLE_CLIENT_ID` secret/environment variable and restart.

Until then the sign-in page shows the Google button in a clearly-labelled "setup needed" state and Manus account
login works normally.

## Security model

| Control | Implementation |
| --- | --- |
| XSS sanitisation | `sanitizeInput()` on every free-text input, agent message, project note and profile field |
| URL validation | `validateUrl()` accepts only `http(s)` to real domains; blocks `javascript:`, `data:`, credentials |
| Prompt-injection shield | 7 deterministic rules run before any model call; matches are blocked and logged |
| State integrity | `generateStateChecksum()` over canonical JSON; tampered snapshots are discarded on hydration |
| PII masking | Privacy Mode masks email/phone on the public profile and printable resume |
| Server sessions | HS256 JWT cookie validated on every request; OAuth `state` bound to a single-use HttpOnly nonce cookie; registration input sanitised server-side |
| CSP | Strict `default-src 'self'`, `script-src 'self' https://accounts.google.com`, `frame-src https://accounts.google.com`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` |
| Response headers | `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` via `<meta>` |
| Rendering | No `dangerouslySetInnerHTML` anywhere; agent markdown is rendered as React nodes |
| Dependencies | `npm audit` reports zero high or critical advisories |

The **System Health & Security** pill in the top bar opens the live diagnostics drawer with an attack sandbox
(XSS, prompt injection, malicious URL, forged localStorage score), the automated test report and the six-pillar
quality audit (Code Quality, Security, Efficiency, Testing, Accessibility, Alignment).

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
  scoring.test.ts         8 unit tests
  security.test.ts        8 penetration tests
  ecosystem-flow.test.tsx 8 end-to-end integration tests
```

Every score is **derived**, never stored: `computeReadiness(state)` is a pure function, so an action in one module
cannot leave another module stale.

## Run

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # 24/24 passing
pnpm build      # type-check + production bundle
```

Optional: set `VITE_GEMINI_API_KEY` to let the AI Career Agent answer with Gemini 2.0 Flash. Without a key the
zero-latency deterministic engine answers from the same live telemetry.

## Security model

| Control | Implementation |
| --- | --- |
| XSS sanitisation | `sanitizeInput()` on every free-text input, agent message, project note and profile field |
| URL validation | `validateUrl()` accepts only `http(s)` to real domains; blocks `javascript:`, `data:`, credentials |
| Prompt-injection shield | 7 deterministic rules run before any model call; matches are blocked and logged |
| State integrity | `generateStateChecksum()` over canonical JSON; tampered snapshots are discarded on hydration |
| PII masking | Privacy Mode masks email/phone on the public profile and printable resume |
| CSP | Strict `default-src 'self'`, `script-src 'self'` (dev preamble whitelisted by SHA-256 hash) |

The **System Health & Security** pill in the top bar opens the live diagnostics drawer with an attack sandbox
(XSS, prompt injection, malicious URL, forged localStorage score) and the automated test report.

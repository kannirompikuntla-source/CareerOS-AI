# CareerOS — delivery checklist

Status: all outcomes delivered. Evidence: `pnpm exec tsc -p tsconfig.app.json --noEmit` clean, `pnpm test` 46/46 passing, `pnpm build` succeeds, dev server HTTP 200 with strict CSP and route manifest.

## [x] Unified reactive architecture
- [x] `src/store/CareerStore.tsx` centralized reactive store backed by `localStorage`.
- [x] Deterministic scoring engine in `src/lib/scoring.ts`; all scores derived, never stored.
- [x] Selecting a target role dynamically recalculates readiness scores across all 8 modules.
- [x] Any action in one module updates the ecosystem immediately and raises a cross-pillar toast.

## [x] 1 · Discover
- [x] Role archetypes (Full-Stack AI Engineer, Cloud & DevOps Architect, Product Data Scientist, AppSec, Mobile AI).
- [x] Market demand signals: demand score, YoY growth, openings, salary band, ranked signal bars.
- [x] Baseline skill-gap diagnostic: per-skill sliders for the selected role.
- [x] Selecting a target role rescopes roadmap, lessons, projects, opportunities, jobs and agent.

## [x] 2 · Roadmap
- [x] Sequenced, milestone-based sprint plan (6 sprints) tailored to the selected role.
- [x] Completing milestones unlocks downstream sprints; locked sprints cannot be completed.
- [x] Milestone completion requires verified lessons and updates readiness with evidence text.
- [x] Completing every linked lesson auto-completes its milestone.

## [x] 3 · Learn & Upskill
- [x] Interactive micro-lessons (key ideas + quiz checkpoints).
- [x] Skill verification checkpoints increment verified proficiency in `CareerStore` (+12, +4 at 90+).
- [x] Failed checkpoints record nothing and explain the concept; filters for roadmap/all/verified.

## [x] 4 · Build & Showcase
- [x] Guided project briefs with requirements, stretch goals, hours and impact.
- [x] Proof-of-work submission: GitHub repo URL, live demo URL, architecture notes.
- [x] Submissions boost readiness (build component) and auto-populate the portfolio.
- [x] URL validation blocks `javascript:` and malformed links and logs the attempt.

## [x] 5 · Opportunities
- [x] Curated hackathons, open-source programs, fellowships and competitions.
- [x] Dynamically matched and ranked by verified skills; met/missing skill chips; min proficiency.
- [x] Joining a program is recorded and raises the opportunities pillar.

## [x] 6 · Professional Identity
- [x] Zero-effort public developer profile compiled from lessons, verified skills and projects.
- [x] Auto-compiled resume with printable/exportable view (`/resume`, print stylesheet).
- [x] "Public Privacy Mode (Mask PII)" toggle redacts email and phone on profile and resume.

## [x] 7 · Internships & Jobs
- [x] Real-time role matching via `src/lib/scoring.ts` with exact fit percentages.
- [x] Missing skill prerequisites listed with a link to the lesson that closes them.
- [x] 1-click apply using CareerOS proof-of-work (skills, projects, milestones, resume snapshot).

## [x] 8 · Your AI Career Agent
- [x] Globally accessible agent (floating panel + `/agent` page + ⌘K).
- [x] Context-aware: reads readiness, missing skills, active roadmap stage, shipped projects.
- [x] Optional `VITE_GEMINI_API_KEY` with instant deterministic fallback engine.
- [x] Answers with clickable actions (Start Lesson →, Ship Project →, View Matched Role →).

## [x] Security & AI guardrails
- [x] `sanitizeInput`, `validateUrl`, `escapeHtml` applied in AgentPanel, Build, Identity, Discover.
- [x] Prompt-injection filter in `src/lib/agent.ts`; blocked attempts logged to the live audit log.
- [x] `generateStateChecksum` detects DevTools tampering; mismatched snapshots are rolled back on load.
- [x] PII masking / privacy mode in Professional Identity.
- [x] Strict CSP + security meta headers in `index.html` (`script-src 'self'`, dev preamble hash-whitelisted).

## [x] Automated testing
- [x] Vitest configured (`vitest`, `@testing-library/react`, `jsdom`), `"test": "vitest run"`.
- [x] `tests/scoring.test.ts` — 8 tests: determinism, 0–100 boundaries, role-switch deltas, gaps, job fit, next action.
- [x] `tests/security.test.ts` — 8 tests: XSS, malicious URLs, prompt injection, checksum tamper, PII, hardening.
- [x] `tests/ecosystem-flow.test.tsx` — 8 tests: Discover → Roadmap → Learn → Build → Jobs → Agent propagation.

## [x] Trust Center
- [x] "System Health & Security" pill in the top bar opens the diagnostics drawer.
- [x] Active controls: XSS Sanitizer, Prompt-Injection Shield, live checksum (with re-verify), PII masking.
- [x] Interactive "Simulate Attack (XSS / Prompt Injection)" sandbox with live results and audit log.
- [x] Automated test report: 40/40 passing · Deterministic Engine Verified.

## [x] Visual & UX standards
- [x] Developer-grade dark UI inspired by Linear, Vercel and Material Design 3.
- [x] Responsive sidebar navigation across all 8 building blocks (mobile drawer).
- [x] Real-time cross-pillar toast notifications on every unlocking action.
- [x] Zero TypeScript or test errors.

## Quality upgrade (v1.1)

Accessibility (skip link, landmarks, aria-current, focus traps, Escape, labelled forms, live regions), efficiency (route-level React.lazy, memoised scoring, debounced persistence), security headers and dependency upgrades (React Router 7, Vite 8, Vitest 5 — `pnpm audit` clean), 40 passing tests and a six-pillar quality audit in the Trust Center. See README for details.

## Student authentication (v1.2)

Sign in and sign up pages with Google Identity Services (activates when GOOGLE_CLIENT_ID is configured) and Manus account fallback, server-side sessions (HS256 cookie), managed MySQL users table, student registration onboarding (university, degree, graduation year, target path), per-student CareerOS state isolation, and three auth UI tests (43 total).

## RBAC, profiles and backups (v1.3)

Student/mentor/admin roles enforced server-side with admin role management and mentor roster, dashboard profile and career-preference editor, daily registration-data snapshots with 30-day retention and JSON export, and six auth/RBAC tests (46 total).

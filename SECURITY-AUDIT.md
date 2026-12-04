# Security & permission audit — admin endpoints

Run `pnpm audit:security` against a running API (defaults to `http://127.0.0.1:3001`). The script creates three short-lived audit accounts (student, mentor, admin), attacks every privileged route with anonymous, forged, tampered and expired sessions, then deletes the accounts. Exit code is non-zero if any check fails.

**Latest run: 37/37 checks passed.**

## What is covered

| Area | Checks |
| --- | --- |
| Anonymous access | 401 on `/api/users/me`, `/api/mentor/students`, `/api/admin/users`, `/api/admin/backups`, `POST /api/admin/backups/run`, backup download, role change |
| Session forgery | Random token, wrong signing secret, `alg: none`, expired token, wrong `appId`, payload swapped to another user id — all rejected (HS256 pinned, payload verified) |
| Role enforcement | Students receive 403 on every admin/mentor route and cannot promote themselves; mentors read the roster but not admin data; role changes take effect on the next request because roles are read from the database, not the token |
| Mass assignment | `PATCH /api/users/me` ignores injected `role`, `id` and `isAdmin` fields |
| Admin invariants | Invalid role rejected (400), unknown user rejected (404), self-demotion blocked, at least one admin must remain |
| Injection | SQL payloads in `:id`, path traversal in backup ids, 5,000-character ids — all rejected without 5xx |
| Request hygiene | 40 KB body rejected with 413, malformed JSON with 400 (previously 500 — fixed), generic error bodies with no stack traces or internals |
| Throttling | 10 failed sign-ins per 15 minutes per IP, then 429 with `Retry-After` (added during this audit) |
| Headers | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, no `X-Powered-By` |

## Findings and fixes

1. **No administrator existed on the live database.** The role migration defaulted the pre-existing account to `student`, so the admin console was unreachable. Added `ensureBootstrapAdmin()` — on startup, when `ADMIN_EMAILS` is unset and no admin exists, the earliest registered account is promoted. The existing account was promoted during verification.
2. **Parser errors returned 500 instead of 4xx.** Oversized bodies and malformed JSON now map to 413 and 400, and internals are no longer echoed.
3. **No brute-force protection on sign-in.** Added a fixed-window limiter (`server/rateLimit.ts`) on `POST /api/auth/google` (10 attempts / 15 min) and `GET /api/auth/manus/start` (30 / 15 min).

## Residual notes

- The limiter is in-memory and per-instance; move it to Redis if the API is scaled horizontally.
- `MANUS_JWT_SECRET` must stay a high-entropy value; sessions are HS256 and are only as strong as that secret.
- Backup downloads are admin-only and scoped by id; snapshots contain personal data, so treat exported JSON accordingly.

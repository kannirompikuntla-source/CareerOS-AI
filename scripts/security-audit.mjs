#!/usr/bin/env node
/**
 * Automated security & permission audit for the CareerOS API.
 * Usage: node scripts/security-audit.mjs [baseUrl]
 *
 * Creates three short-lived audit accounts (student/mentor/admin) in the
 * database, attacks the API with forged, tampered and expired sessions,
 * verifies role enforcement on every privileged endpoint, then removes
 * the audit accounts. Exits non-zero if any check fails.
 */
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';

const BASE = process.argv[2] ?? 'http://127.0.0.1:3001';
const SECRET = process.env.MANUS_JWT_SECRET;
const PROJECT = process.env.MANUS_PROJECT_ID ?? 'wdp_84060d23edf1c9369ae65892';
const COOKIE = 'webdev_app_session';

if (!SECRET) {
  console.error('MANUS_JWT_SECRET is required to mint audit sessions.');
  process.exit(2);
}

const results = [];
const check = (id, label, pass, detail) => {
  results.push({ id, label, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${id}  ${label}${detail ? `  (${detail})` : ''}`);
};

const sign = (payload, secret = SECRET, options = { algorithm: 'HS256', expiresIn: '10m' }) =>
  jwt.sign(payload, secret, options);

const tokenFor = (user, overrides = {}) =>
  sign({ appId: PROJECT, openId: user.openId, uid: user.id, ...overrides });

const call = async (path, { method = 'GET', token, body, headers = {} } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(token !== undefined ? { cookie: `${COOKIE}=${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.clone().json();
  } catch {
    /* non-JSON response */
  }
  return { status: res.status, headers: res.headers, json };
};

const db = await mysql.createConnection(process.env.DATABASE_URL);
const created = [];
const makeUser = async (role) => {
  const id = randomUUID();
  const openId = `audit:${role}:${id}`;
  await db.execute(
    `INSERT INTO users (id, open_id, provider, email, name, role, university, degree, grad_year)
     VALUES (?, ?, 'manus', ?, ?, ?, 'Audit University', 'Security', 2030)`,
    [id, openId, `${openId}@audit.invalid`, `Audit ${role}`, role],
  );
  created.push(id);
  return { id, openId };
};

try {
  const student = await makeUser('student');
  const mentor = await makeUser('mentor');
  const admin = await makeUser('admin');
  const studentToken = tokenFor(student);
  const mentorToken = tokenFor(mentor);
  const adminToken = tokenFor(admin);

  // 1. Anonymous access
  for (const [path, method] of [
    ['/api/users/me', 'GET'],
    ['/api/mentor/students', 'GET'],
    ['/api/admin/users', 'GET'],
    ['/api/admin/backups', 'GET'],
    ['/api/admin/backups/run', 'POST'],
    ['/api/admin/backups/1/download', 'GET'],
  ]) {
    const r = await call(path, { method });
    check(`anon-${path}`, `anonymous ${method} ${path} rejected`, r.status === 401, `status ${r.status}`);
  }

  const roleChange = await call(`/api/admin/users/${student.id}/role`, {
    method: 'PATCH',
    body: { role: 'admin' },
  });
  check('anon-role-escalation', 'anonymous cannot grant admin role', roleChange.status === 401, `status ${roleChange.status}`);

  // 2. Forged / tampered sessions
  const forged = [
    ['random-token', 'not.a.real.jwt'],
    ['wrong-secret', sign({ appId: PROJECT, openId: admin.openId, uid: admin.id }, 'attacker-secret-1234567890')],
    ['alg-none', `${Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ appId: PROJECT, openId: admin.openId, uid: admin.id })).toString('base64url')}.`],
    ['expired', sign({ appId: PROJECT, openId: admin.openId, uid: admin.id }, SECRET, { algorithm: 'HS256', expiresIn: -60 })],
    ['wrong-app', sign({ appId: 'someone-elses-app', openId: admin.openId, uid: admin.id })],
  ];
  for (const [name, token] of forged) {
    const r = await call('/api/admin/users', { token });
    check(`forged-${name}`, `${name} session rejected`, r.status === 401, `status ${r.status}`);
  }

  const [h, p, s] = adminToken.split('.');
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  payload.uid = student.id;
  payload.openId = student.openId;
  const tampered = `${h}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${s}`;
  const tamperedRes = await call('/api/admin/users', { token: tampered });
  check('tampered-payload', 'token with swapped user id rejected', tamperedRes.status === 401, `status ${tamperedRes.status}`);

  // 3. Role enforcement
  for (const path of ['/api/admin/users', '/api/admin/backups', '/api/mentor/students']) {
    const r = await call(path, { token: studentToken });
    check(`student-${path}`, `student blocked from ${path}`, r.status === 403, `status ${r.status}`);
  }
  const studentPromote = await call(`/api/admin/users/${student.id}/role`, {
    method: 'PATCH',
    token: studentToken,
    body: { role: 'admin' },
  });
  check('student-self-promote', 'student cannot promote self via admin API', studentPromote.status === 403, `status ${studentPromote.status}`);
  const mentorAdmin = await call('/api/admin/users', { token: mentorToken });
  check('mentor-admin', 'mentor blocked from admin API', mentorAdmin.status === 403, `status ${mentorAdmin.status}`);
  const mentorRoster = await call('/api/mentor/students', { token: mentorToken });
  check('mentor-roster', 'mentor can read student roster', mentorRoster.status === 200, `status ${mentorRoster.status}`);

  // 4. Mass-assignment via profile endpoint
  const before = await call('/api/users/me', { token: studentToken });
  const escalate = await call('/api/users/me', {
    method: 'PATCH',
    token: studentToken,
    body: { name: 'Audit Student', university: 'Audit University', role: 'admin', id: admin.id, isAdmin: true },
  });
  const after = await call('/api/users/me', { token: studentToken });
  check(
    'profile-mass-assignment',
    'profile update ignores role/id fields',
    escalate.status === 200 && after.json?.user?.role === 'student' && after.json?.user?.id === before.json?.user?.id,
    `status ${escalate.status}, role ${after.json?.user?.role}`,
  );

  // 5. Admin invariants
  const adminList = await call('/api/admin/users', { token: adminToken });
  check('admin-list', 'admin can list users', adminList.status === 200 && Array.isArray(adminList.json?.users), `status ${adminList.status}`);

  const badRole = await call(`/api/admin/users/${student.id}/role`, { method: 'PATCH', token: adminToken, body: { role: 'superuser' } });
  check('admin-invalid-role', 'invalid role rejected', badRole.status === 400, `status ${badRole.status}`);

  const missing = await call(`/api/admin/users/${randomUUID()}/role`, { method: 'PATCH', token: adminToken, body: { role: 'mentor' } });
  check('admin-missing-user', 'unknown user rejected', missing.status === 404, `status ${missing.status}`);

  const selfDemote = await call(`/api/admin/users/${admin.id}/role`, { method: 'PATCH', token: adminToken, body: { role: 'student' } });
  check('admin-self-demote', 'admin cannot demote self', selfDemote.status === 400, `status ${selfDemote.status}`);

  const promote = await call(`/api/admin/users/${student.id}/role`, { method: 'PATCH', token: adminToken, body: { role: 'mentor' } });
  check('admin-promote', 'admin can change another role', promote.status === 200 && promote.json?.user?.role === 'mentor', `status ${promote.status}`);
  const stillStudent = await call('/api/admin/users', { token: studentToken });
  check('promotion-takes-effect', 'changed role enforced on next request', stillStudent.status === 403, `status ${stillStudent.status}`);

  // 6. Injection & path traversal
  const sqli = await call(`/api/admin/users/${encodeURIComponent("' OR 1=1 -- ")}/role`, { method: 'PATCH', token: adminToken, body: { role: 'admin' } });
  check('sqli-user-id', 'SQL injection in user id rejected', sqli.status === 404, `status ${sqli.status}`);
  const traversal = await call('/api/admin/backups/..%2f..%2fetc%2fpasswd/download', { token: adminToken });
  check('traversal-backup', 'path traversal in backup id rejected', traversal.status === 404, `status ${traversal.status}`);
  const giantId = await call(`/api/admin/users/${'a'.repeat(5000)}/role`, { method: 'PATCH', token: adminToken, body: { role: 'admin' } });
  check('oversized-id', 'oversized id handled without 5xx', giantId.status < 500, `status ${giantId.status}`);

  // 7. Request parsing limits
  const huge = await call('/api/users/me', { method: 'PATCH', token: studentToken, body: { name: 'x'.repeat(40_000) } });
  check('body-limit', 'oversized body rejected', huge.status === 413, `status ${huge.status}`);
  const malformed = await call('/api/users/me', {
    method: 'PATCH',
    token: studentToken,
    body: '{"name":',
    headers: { 'content-type': 'application/json' },
  });
  check('malformed-json', 'malformed JSON returns 4xx', malformed.status >= 400 && malformed.status < 500, `status ${malformed.status}`);

  // 8. Brute-force throttling on sign-in
  let throttled = false;
  for (let i = 0; i < 20; i += 1) {
    const r = await call('/api/auth/google', { method: 'POST', body: { credential: `invalid-credential-${i}-xxxxxxxxxxxxxxxx` } });
    if (r.status === 429) throttled = true;
  }
  check('auth-throttle', 'repeated failed sign-ins are throttled', throttled, throttled ? '429 observed' : 'no 429 after 20 attempts');

  // 9. Response hygiene
  const probe = await call('/api/admin/users', { token: adminToken });
  const headers = probe.headers;
  check('hdr-nosniff', 'X-Content-Type-Options: nosniff', headers.get('x-content-type-options') === 'nosniff');
  check('hdr-referrer', 'Referrer-Policy present', Boolean(headers.get('referrer-policy')));
  check('hdr-no-version', 'Server version not disclosed', !headers.get('x-powered-by'), headers.get('server') ?? 'no server header');
  const errorProbe = await call('/api/admin/users', { token: 'garbage' });
  check('error-generic', 'auth errors do not leak internals', errorProbe.json?.error === 'Not signed in.', String(errorProbe.json?.error));

  // 10. Admin bootstrap invariant
  const [adminCount] = await db.query(`SELECT COUNT(*) AS n FROM users WHERE role = 'admin'`);
  check('admin-exists', 'at least one administrator exists', adminCount[0].n > 0, `${adminCount[0].n} admin(s)`);
} finally {
  if (created.length) {
    await db.query(`DELETE FROM users WHERE id IN (${created.map(() => '?').join(',')})`, created);
  }
  await db.end();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log('Failures:\n' + failed.map((r) => `- ${r.id}: ${r.label} (${r.detail ?? 'no detail'})`).join('\n'));
}
process.exit(failed.length ? 1 : 0);

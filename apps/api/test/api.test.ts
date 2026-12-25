import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { buildApp, cleanup } from '../src/app.ts';
import { QUESTIONS } from '../src/bank.ts';
import type { Config } from '../src/config.ts';
import { connect } from '../src/db.ts';
import { createMailer, type Mailer } from '../src/mail.ts';
import { migrate } from '../src/migrate.ts';
import { firstSuperAdmin } from '../src/super-admin.ts';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://wirdan:wirdan@localhost:5432/wirdan_test';
if (!/test/.test(new URL(url).pathname)) throw new Error('Refusing to wipe a database whose name does not contain "test".');
const config: Config = { databaseUrl: url, jwtSecret: 'x'.repeat(40), port: 0, host: '', origins: ['https://app.example'], trustProxy: false, production: false, databaseSsl: false };
const db = connect(url); const sent: { to: string; code: string; ref?: string; kind?: string }[] = [];
const mail: Mailer = { resetCode: async (to, code) => { sent.push({ to, code }); }, deletionCode: async (to, code, ref) => { sent.push({ to, code, ref, kind: 'code' }); }, deletionDone: async (to, ref) => { sent.push({ to, code: '', ref, kind: 'done' }); } };
const mailed = async (n: number) => { for (let i = 0; i < 50 && sent.length < n; i++) await new Promise((r) => setTimeout(r, 20)); assert.equal(sent.length, n); }; type App = Awaited<ReturnType<typeof buildApp>>; let app: App, noMail: App;
const PW = 'a long password 1';
const call = async (method: string, path: string, o: { body?: unknown; token?: string; headers?: Record<string, string>; on?: App; raw?: Buffer } = {}) => {
  const r = await (o.on ?? app).inject({ method: method as 'GET', url: path, headers: { ...(o.token ? { authorization: `Bearer ${o.token}` } : {}), ...o.headers }, ...(o.raw ? { payload: o.raw } : o.body !== undefined ? { payload: o.body as object } : {}) });
  return { status: r.statusCode, json: (() => { try { return r.json(); } catch { return null; } })(), text: r.body, headers: r.headers, raw: r.rawPayload };
};
const reg = async (n: string, role = 'user') => { const r = await call('POST', '/v1/auth/register', { body: { email: `${n}@Example.com`, password: PW, name: n.length > 1 ? n : n + n } }); assert.equal(r.status, 201); if (role !== 'user') await db.query('UPDATE users SET role = $2 WHERE id = $1', [r.json.user.id, role]); return { id: r.json.user.id as string, token: r.json.access as string, refresh: r.json.refresh as string }; };

before(async () => { await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public'); assert.deepEqual(await migrate(db), ['001_init.sql', '002_deletion_requests.sql']); assert.deepEqual(await migrate(db), []); app = await buildApp(config, db, { rateLimit: true, mail }); noMail = await buildApp(config, db, { mail: null }); });
// Strict routes allow 5-10 calls a minute per address, so each test gets a fresh server; the limit itself is tested below.
beforeEach(async () => { await db.query(`TRUNCATE users, content, app_errors, usage_daily, media, deletion_requests CASCADE; DELETE FROM settings WHERE key = 'riwayat'`); await app.close(); app = await buildApp(config, db, { mail }); });
after(async () => { await app.close(); await noMail.close(); await db.end(); });

test('register, login, profile and validation', async () => {
  const u = await reg('ali'); assert.equal((await call('POST', '/v1/auth/register', { body: { email: 'ALI@example.com', password: PW } })).json.error, 'email_taken');
  assert.equal((await call('POST', '/v1/auth/register', { body: { email: 'b@example.com', password: 'short' } })).status, 400);
  const l = await call('POST', '/v1/auth/login', { body: { email: 'ali@example.com', password: PW } }); assert.equal(l.status, 200); assert.deepEqual(l.json.user, { id: u.id, email: 'ali@example.com', name: 'ali', showOnBoard: false });
  assert.doesNotMatch(l.text, /password|scrypt/); assert.match((await db.query('SELECT password_hash FROM users')).rows[0].password_hash, /^scrypt\$/);
  for (const e of ['ali@example.com', 'none@example.com']) { const r = await call('POST', '/v1/auth/login', { body: { email: e, password: 'wrong password' } }); assert.deepEqual([r.status, r.json.error], [401, 'invalid_credentials']); }
  const p = await call('PATCH', '/v1/me', { token: u.token, body: { name: 'علي', showOnBoard: true } }); assert.deepEqual([p.json.user.name, p.json.user.showOnBoard], ['علي', true]);
  assert.equal((await call('PATCH', '/v1/me', { token: u.token, body: { role: 'super_admin' } })).status, 400); assert.equal((await call('GET', '/v1/me')).status, 401); assert.equal((await call('GET', '/v1/me', { token: u.token.slice(0, -3) + 'abc' })).status, 401);
});
test('refresh tokens rotate; stolen ones revoke the family', async () => {
  const u = await reg('a'); const r1 = await call('POST', '/v1/auth/refresh', { body: { refresh: u.refresh } }); assert.equal(r1.status, 200); assert.notEqual(r1.json.refresh, u.refresh);
  await db.query(`UPDATE sessions SET used_at = now() - interval '1 minute' WHERE used_at IS NOT NULL`); assert.equal((await call('POST', '/v1/auth/refresh', { body: { refresh: u.refresh } })).status, 401); assert.equal((await call('POST', '/v1/auth/refresh', { body: { refresh: r1.json.refresh } })).status, 401);
  const l = await call('POST', '/v1/auth/login', { body: { email: 'a@example.com', password: PW } }); assert.equal((await call('POST', '/v1/auth/logout', { body: { refresh: l.json.refresh } })).status, 204); assert.equal((await call('POST', '/v1/auth/refresh', { body: { refresh: l.json.refresh } })).status, 401);
  assert.equal((await db.query('SELECT count(*)::int n FROM sessions WHERE token_hash = $1', [l.json.refresh])).rows[0].n, 0);
});
test('password change and reset end every older session', async () => {
  const u = await reg('a'); assert.equal((await call('POST', '/v1/me/password', { token: u.token, body: { current: 'nope', password: 'another password' } })).status, 403);
  const c = await call('POST', '/v1/me/password', { token: u.token, body: { current: PW, password: 'another password' } }); assert.equal(c.status, 200); assert.equal((await call('GET', '/v1/me', { token: u.token })).status, 401); assert.equal((await call('GET', '/v1/me', { token: c.json.access })).status, 200);
  sent.length = 0; assert.equal((await call('POST', '/v1/auth/forgot', { body: { email: 'none@example.com' } })).status, 204); assert.equal((await call('POST', '/v1/auth/forgot', { body: { email: 'a@example.com' } })).status, 204); for (let i = 0; i < 50 && !sent.length; i++) await new Promise((r) => setTimeout(r, 20)); assert.equal(sent.length, 1); assert.equal(sent[0].to, 'a@example.com');
  assert.equal((await call('POST', '/v1/auth/reset', { body: { email: 'a@example.com', code: 'WRONGCODE1', password: PW } })).json.error, 'invalid_code'); assert.equal((await call('POST', '/v1/auth/reset', { body: { email: 'a@example.com', code: sent[0].code.toLowerCase(), password: PW } })).status, 204);
  assert.equal((await call('GET', '/v1/me', { token: c.json.access })).status, 401); assert.equal((await call('POST', '/v1/auth/reset', { body: { email: 'a@example.com', code: sent[0].code, password: PW } })).status, 400); assert.equal((await call('POST', '/v1/auth/login', { body: { email: 'a@example.com', password: PW } })).status, 200);
  assert.deepEqual((({ status, json }) => [status, json.error])(await call('POST', '/v1/auth/forgot', { on: noMail, body: { email: 'a@example.com' } })), [503, 'email_not_configured']);
});
test('a reset code dies after five wrong guesses', async () => { const u = await reg('a'); sent.length = 0; await call('POST', '/v1/auth/forgot', { body: { email: 'a@example.com' } }); for (let i = 0; i < 50 && !sent.length; i++) await new Promise((r) => setTimeout(r, 20)); await db.query('UPDATE reset_codes SET attempts = 5 WHERE user_id = $1', [u.id]); assert.equal((await call('POST', '/v1/auth/reset', { body: { email: 'a@example.com', code: sent[0].code, password: PW } })).status, 400); });
test('password guessing is limited', async () => { await reg('guess'); const s = []; for (let i = 0; i < 12; i++) s.push((await call('POST', '/v1/auth/login', { body: { email: 'guess@example.com', password: 'wrong' } })).status); assert.equal(s[0], 401); assert.equal(s.at(-1), 429); });
test('sync detects conflicts and isolates users', async () => {
  const a = await reg('a'), b = await reg('b'); assert.deepEqual((await call('GET', '/v1/sync', { token: a.token })).json, { version: 0, data: null }); const data = { xp: 5, note: 'ختمة' };
  assert.equal((await call('PUT', '/v1/sync', { token: a.token, body: { baseVersion: 0, data } })).json.version, 1); assert.equal((await call('PUT', '/v1/sync', { token: a.token, body: { baseVersion: 0, data } })).status, 409); assert.equal((await call('PUT', '/v1/sync', { token: a.token, body: { baseVersion: 1, data: { xp: 9 } } })).json.version, 2);
  assert.deepEqual((await call('GET', '/v1/sync', { token: a.token })).json, { version: 2, data: { xp: 9 } }); assert.equal((await call('GET', '/v1/sync', { token: b.token })).json.data, null); assert.equal((await call('PUT', '/v1/sync', { token: a.token, body: { baseVersion: 2, data: { x: 'y'.repeat(1100000) } } })).status, 413);
});
test('deleting the account removes every row; the public form works too', async () => {
  const a = await reg('a'); await reg('b'); await call('PUT', '/v1/sync', { token: a.token, body: { baseVersion: 0, data: {} } }); await call('POST', '/v1/quiz/results', { token: a.token, body: { id: 'r', mode: 'daily', day: '2026-01-01', answers: [{ id: QUESTIONS[0].id, choice: 0 }] } });
  assert.equal((await call('DELETE', '/v1/me', { token: a.token, body: { password: 'wrong' } })).status, 403); assert.equal((await call('DELETE', '/v1/me', { token: a.token, body: { password: PW } })).json.status, 'completed'); assert.equal((await call('GET', '/v1/me', { token: a.token })).status, 401); assert.equal((await call('POST', '/v1/auth/refresh', { body: { refresh: a.refresh } })).status, 401);
  for (const t of ['user_data', 'quiz_results', 'quiz_points']) assert.equal((await db.query(`SELECT count(*)::int n FROM ${t}`)).rows[0].n, 0); const form = (p: string) => call('POST', '/account-deletion?lang=en', { raw: Buffer.from(new URLSearchParams({ email: 'b@example.com', password: p }).toString()), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.equal((await form('bad')).status, 401); assert.match((await form(PW)).text, /have been deleted/); assert.equal((await db.query('SELECT count(*)::int n FROM users')).rows[0].n, 0);
});
test('website deletion with the password: checked, recorded without personal data, sessions ended, owner told', async () => {
  const a = await reg('a'); const other = await reg('b'); sent.length = 0; const del = (body: object) => call('POST', '/v1/deletion-requests', { body });
  assert.equal((await del({ email: 'a@example.com', password: PW })).status, 400, 'needs an explicit confirmation'); assert.equal((await del({ email: 'a@example.com', password: 'not it at all', confirm: true })).status, 401);
  assert.equal((await db.query('SELECT count(*)::int n FROM deletion_requests')).rows[0].n, 0);
  await db.query('UPDATE users SET disabled = true WHERE id = $1', [a.id]); // a suspended owner may still delete
  const r = await del({ email: 'A@example.com', password: PW, confirm: true, lang: 'fr' }); assert.deepEqual([r.status, r.json.status], [200, 'completed']);
  const row = (await db.query('SELECT * FROM deletion_requests')).rows[0]; assert.deepEqual([row.status, row.method, row.source, row.email, row.user_id, row.code_hash], ['completed', 'password', 'web', null, null, null]);
  const st = await call('GET', `/v1/deletion-requests/${r.json.ref.toLowerCase()}`); assert.equal(st.json.status, 'completed'); assert.ok(st.json.closedAt); assert.doesNotMatch(st.text, /example\.com/);
  assert.equal((await call('POST', '/v1/auth/refresh', { body: { refresh: a.refresh } })).status, 401); await mailed(1); assert.deepEqual(sent[0], { to: 'a@example.com', code: '', ref: r.json.ref, kind: 'done' });
  assert.equal((await call('GET', '/v1/me', { token: other.token })).status, 200); assert.equal((await call('GET', '/v1/deletion-requests/ZZZZZZZZZZ')).status, 404);
});
test('website deletion without the password: a code proves ownership, strangers learn nothing', async () => {
  await reg('a'); sent.length = 0; const open = (email: string, on?: App) => call('POST', '/v1/deletion-requests', { on, body: { email, confirm: true, lang: 'en' } }); const confirm = (ref: string, code: string) => call('POST', `/v1/deletion-requests/${ref}/confirm`, { body: { code } });
  const r = await open('a@example.com'), ghost = await open('ghost@example.com'); assert.deepEqual([r.status, r.json.status, r.json.codeSent], [202, 'pending', true]); assert.deepEqual([ghost.status, ghost.json.status, ghost.json.codeSent], [202, 'pending', true]); await mailed(1); assert.equal(sent[0].to, 'a@example.com');
  assert.equal((await open('a@example.com')).json.error, 'already_requested'); assert.equal((await open('ghost@example.com')).json.error, 'already_requested');
  assert.deepEqual([(await confirm(r.json.ref, 'WRONGCODE2')).json.error, (await confirm(ghost.json.ref, sent[0].code)).json.error], ['invalid_code', 'invalid_code']); assert.equal((await db.query('SELECT count(*)::int n FROM users')).rows[0].n, 1);
  assert.equal((await confirm(r.json.ref, sent[0].code.toLowerCase())).json.status, 'completed'); await mailed(2); assert.equal((await db.query('SELECT count(*)::int n FROM users')).rows[0].n, 0); assert.equal((await confirm(r.json.ref, sent[0].code)).status, 400);
});
test('a deletion code dies after five guesses, after 30 minutes, and when replaced', async () => {
  await reg('a'); const open = async () => { sent.length = 0; const r = await call('POST', '/v1/deletion-requests', { body: { email: 'a@example.com', confirm: true } }); await mailed(1); return { ref: r.json.ref as string, code: sent[0].code }; }; const use = async (x: { ref: string; code: string }) => (await call('POST', `/v1/deletion-requests/${x.ref}/confirm`, { body: { code: x.code } })).status;
  const one = await open(); await db.query('UPDATE deletion_requests SET attempts = 5'); assert.equal(await use(one), 400); await db.query(`UPDATE deletion_requests SET attempts = 0, created_at = now() - interval '31 minutes'`); assert.equal(await use(one), 400);
  const two = await open(); assert.equal((await call('GET', `/v1/deletion-requests/${one.ref}`)).json.reason, 'replaced'); await db.query(`UPDATE deletion_requests SET created_at = now() WHERE ref = $1`, [one.ref]); assert.equal(await use(one), 400); assert.equal(await use(two), 200);
});
test('requests that need a person: Super Admin approves or rejects; interrupted and forgotten ones are tidied', async () => {
  await reg('a'); await reg('b'); await reg('c'); const boss = await reg('boss', 'super_admin'), staff = await reg('staff', 'admin'); const open = async (n: string) => (await call('POST', '/v1/deletion-requests', { on: noMail, body: { email: `${n}@example.com`, confirm: true } })).json;
  const a = await open('a'); assert.equal(a.codeSent, false); const g = await open('ghost'); const list = (await call('GET', '/v1/admin/deletions?status=pending', { token: staff.token })).json; assert.equal(list.total, 2); const id = (ref: string) => list.rows.find((x: any) => x.ref === ref).id; assert.deepEqual(list.rows.map((x: any) => x.exists).sort(), [false, true]);
  const approve = (i: string, token: string, password = PW) => call('POST', `/v1/admin/deletions/${i}/approve`, { token, body: { password } }); assert.equal((await approve(id(a.ref), staff.token)).status, 403); assert.equal((await approve(id(a.ref), boss.token, 'wrong')).status, 403);
  assert.equal((await approve(id(a.ref), boss.token)).json.status, 'completed'); assert.equal((await approve(id(a.ref), boss.token)).json.error, 'request_closed'); assert.equal((await db.query(`SELECT count(*)::int n FROM users WHERE email = 'a@example.com'`)).rows[0].n, 0);
  assert.equal((await call('POST', `/v1/admin/deletions/${id(g.ref)}/reject`, { token: staff.token })).status, 403); assert.equal((await call('POST', `/v1/admin/deletions/${id(g.ref)}/reject`, { token: boss.token })).status, 204); assert.equal((await call('GET', `/v1/deletion-requests/${g.ref}`)).json.status, 'rejected');
  assert.doesNotMatch(JSON.stringify((await db.query(`SELECT action, target, detail FROM audit_log WHERE action LIKE 'deletion.%'`)).rows), /example\.com/);
  const b = await open('b'), c = await open('c'); await db.query(`UPDATE deletion_requests SET status = 'processing', method = 'manual', updated_at = now() - interval '5 minutes' WHERE ref = $1`, [b.ref]); await db.query(`UPDATE deletion_requests SET created_at = now() - interval '31 days' WHERE ref = $1`, [c.ref]); await cleanup(db);
  const st = async (ref: string) => { const j = (await call('GET', `/v1/deletion-requests/${ref}`)).json; return [j.status, j.reason]; }; assert.deepEqual([await st(b.ref), await st(c.ref)], [['completed', null], ['rejected', 'expired']]); assert.deepEqual((await db.query(`SELECT email FROM users WHERE role = 'user'`)).rows, [{ email: 'c@example.com' }]);
  await db.query(`UPDATE deletion_requests SET closed_at = now() - interval '366 days'`); await cleanup(db); assert.equal((await db.query('SELECT count(*)::int n FROM deletion_requests')).rows[0].n, 0);
  const last = await call('POST', '/v1/deletion-requests', { body: { email: 'boss@example.com', password: PW, confirm: true } }); assert.deepEqual([last.status, last.json.error], [409, 'last_super_admin']); assert.equal((await db.query('SELECT status, reason FROM deletion_requests')).rows[0].reason, 'last_super_admin');
});
test('mail goes out over HTTPS when a Brevo key is set; no provider means no mailer', async () => {
  assert.equal(createMailer(config), null); assert.equal(createMailer({ ...config, brevoKey: 'k' }), null); const old = globalThis.fetch; const seen: any[] = [];
  globalThis.fetch = (async (u: string, o: any) => { seen.push([u, o.headers['api-key'], JSON.parse(o.body)]); return new Response('{}', { status: seen.length > 1 ? 401 : 201 }); }) as typeof fetch;
  try { const m = createMailer({ ...config, brevoKey: 'k', mailFrom: 'WIRDAN <a@b.co>' })!; await m.deletionCode('x@y.zz', 'CODE', 'REF', 'en'); assert.equal(seen[0][0], 'https://api.brevo.com/v3/smtp/email'); assert.deepEqual([seen[0][1], seen[0][2].sender, seen[0][2].to], ['k', { email: 'a@b.co', name: 'WIRDAN' }, [{ email: 'x@y.zz' }]]); assert.match(seen[0][2].textContent, /CODE[\s\S]*REF/); await assert.rejects(m.deletionDone('x@y.zz', 'REF', 'ar'), /401/); } finally { globalThis.fetch = old; }
});
test('quiz points are computed by the server and cannot be repeated', async () => {
  const a = await reg('a'), b = await reg('b'); await call('PATCH', '/v1/me', { token: a.token, body: { showOnBoard: true } }); const mc = QUESTIONS.find((q) => q.type === 'mc')!, tf = QUESTIONS.find((q) => q.type === 'tf' && q.answer === true)!;
  const body = { id: 'r1', mode: 'daily', day: '2026-01-01', answers: [{ id: mc.id, choice: 0 }, { id: mc.id, choice: 0 }, { id: tf.id, choice: 1 }, { id: 'gen-count-2', choice: 0 }, { id: 'nope', choice: 0 }] };
  assert.deepEqual((await call('POST', '/v1/quiz/results', { token: a.token, body })).json, { points: (mc.level + tf.level) * 2, correct: 2 }); assert.equal((await call('POST', '/v1/quiz/results', { token: a.token, body })).json.points, 0); assert.equal((await call('POST', '/v1/quiz/results', { token: a.token, body: { ...body, id: 'r2' } })).json.points, 0);
  assert.deepEqual((await call('POST', '/v1/quiz/results', { token: b.token, body: { ...body, answers: [{ id: mc.id, choice: 1 }, { id: tf.id, choice: 0 }, { id: tf.id, choice: 1 }] } })).json, { points: 0, correct: 0 }); await call('POST', '/v1/quiz/results', { token: b.token, body: { ...body, id: 'r3', answers: [{ id: mc.id, choice: 0 }] } });
  for (const p of ['week', 'month', 'all']) { const r = (await call('GET', `/v1/leaderboard?period=${p}`, { token: a.token })).json.rows; assert.deepEqual(r, [{ rank: 1, name: 'aa', points: (mc.level + tf.level) * 2, me: true }]); } const rb = (await call('GET', '/v1/leaderboard', { token: b.token })).json.rows; assert.equal(rb.length, 2); assert.deepEqual([rb[1].name, rb[1].rank, rb[1].me], ['bb', 2, true]);
});
test('content: ads off by default, drafts hidden, etag', async () => {
  const r = await call('GET', '/v1/content'); assert.equal(r.status, 200); assert.equal(r.json.ads.enabled, false); assert.deepEqual(r.json.ads.placements, {}); assert.equal((await call('GET', '/v1/content', { headers: { 'if-none-match': r.headers.etag as string } })).status, 304);
  const { token } = await reg('ed', 'admin'); const t3 = ['عنوان', 'Titre', 'Title']; const art = { title: t3, body: t3, source: 'صحيح البخاري' }; await call('PUT', '/v1/admin/content/article/x', { token, body: { data: art, published: false } }); assert.equal((await call('GET', '/v1/content')).json.articles.length, 0); await call('PUT', '/v1/admin/content/article/x', { token, body: { data: art, published: true } }); const a = (await call('GET', '/v1/content')).json.articles[0]; assert.equal(a.source, art.source); assert.ok(Date.parse(a.published));
  assert.equal((await call('PUT', '/v1/admin/content/article/x', { token, body: { data: { ...art, source: '' }, published: true } })).status, 400);
  const q = QUESTIONS[0]; const { id, ...data } = q; assert.equal((await call('PUT', `/v1/admin/content/question/${id}`, { token, body: { data, published: false } })).status, 200); assert.deepEqual((await call('GET', '/v1/content')).json.removedQuestions, [id]); const u = await reg('u'); assert.equal((await call('POST', '/v1/quiz/results', { token: u.token, body: { id: 'z', mode: 'daily', day: '2026-01-01', answers: [{ id, choice: 0 }] } })).json.correct, 0);
  const all = (await call('GET', '/v1/admin/content/question', { token })).json.rows; assert.equal(all.length, QUESTIONS.length); assert.equal((await call('DELETE', `/v1/admin/content/question/${id}`, { token })).status, 204); assert.deepEqual((await call('GET', '/v1/content')).json.removedQuestions, []);
  const key = 'Prayer / time'; assert.equal((await call('PUT', `/v1/admin/content/translation/${encodeURIComponent(key)}`, { token, body: { data: { fr: 'Heure' }, published: true } })).status, 200); assert.deepEqual((await call('GET', '/v1/content')).json.translations, { [key]: { fr: 'Heure' } });
  assert.equal((await call('PUT', '/v1/admin/content/reciter/x', { token, body: { data: { ar: 'ا', en: 'A', riwaya: 'hafs', base: 'http://insecure.example' }, published: true } })).status, 400); assert.equal((await call('PUT', '/v1/admin/content/mushaf/1', { token, body: { data: {}, published: true } })).status, 400);
});
test('media accepts real images only', async () => {
  const { token } = await reg('ed', 'admin'); const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(20)]); const h = { 'content-type': 'image/png' };
  const r = await call('POST', '/v1/admin/media', { token, raw: png, headers: h }); assert.equal(r.status, 201); const g = await call('GET', `/v1${r.json.url}`); assert.deepEqual(g.raw, png); assert.equal(g.headers['content-type'], 'image/png'); assert.equal(g.headers['x-content-type-options'], 'nosniff');
  assert.equal((await call('POST', '/v1/admin/media', { token, raw: Buffer.from('<svg onload=alert(1)>'), headers: h })).status, 415); assert.equal((await call('POST', '/v1/admin/media', { raw: png, headers: h })).status, 401);
});
test('every admin route refuses guests and ordinary users; super routes refuse admins', async () => {
  const u = await reg('u'), a = await reg('a', 'admin'); const id = u.id; const art = '/content/article';
  const routes: [string, string][] = [['GET', '/stats'], ['GET', '/users'], ['POST', `/users/${id}/status`], ['POST', `/users/${id}/reset-code`], ['POST', `/users/${id}/role`], ['POST', `/users/${id}/delete`], ['GET', art], ['PUT', `${art}/x`], ['DELETE', `${art}/x`], ['GET', '/deletions'], ['POST', `/deletions/${id}/approve`], ['POST', `/deletions/${id}/reject`], ['GET', '/ads'], ['PUT', '/ads'], ['GET', '/errors'], ['POST', `/errors/${id}`], ['GET', '/audit'], ['GET', '/sources'], ['POST', '/media'], ['GET', '/riwayat'], ['PUT', '/riwayat/countries'], ['POST', '/riwayat/warsh/approve'], ['POST', '/riwayat/warsh/revoke']];
  for (const [m, p] of routes) { assert.deepEqual([m, p, (await call(m, `/v1/admin${p}`)).status], [m, p, 401]); assert.deepEqual([m, p, (await call(m, `/v1/admin${p}`, { token: u.token })).status], [m, p, 403]); }
  for (const [m, p] of [['POST', `/deletions/${id}/approve`], ['POST', `/deletions/${id}/reject`], ['POST', `/users/${id}/role`], ['POST', `/users/${id}/delete`], ['PUT', '/ads'], ['GET', '/audit'], ['PUT', '/riwayat/countries'], ['POST', '/riwayat/warsh/approve'], ['POST', '/riwayat/warsh/revoke']]) assert.equal((await call(m, `/v1/admin${p}`, { token: a.token, body: m === 'GET' ? undefined : {} })).status, 403);
});
test('user management respects roles, passwords and the last Super Admin', async () => {
  const s = await reg('root', 'super_admin'), a = await reg('adm', 'admin'), a2 = await reg('adm2', 'admin'), u = await reg('u'); const st = (t: string, id: string, disabled: boolean) => call('POST', `/v1/admin/users/${id}/status`, { token: t, body: { disabled } });
  assert.equal((await st(a.token, u.id, true)).status, 204); assert.equal((await call('GET', '/v1/me', { token: u.token })).status, 401); assert.equal((await call('POST', '/v1/auth/login', { body: { email: 'u@example.com', password: PW } })).json.error, 'account_disabled'); assert.equal((await st(a.token, u.id, false)).status, 204);
  for (const id of [a2.id, s.id]) assert.equal((await st(a.token, id, true)).status, 403); assert.equal((await st(a.token, a.id, true)).status, 409); assert.equal((await call('POST', `/v1/admin/users/${a2.id}/reset-code`, { token: a.token, body: {} })).status, 403);
  const role = (id: string, r: string, password = PW) => call('POST', `/v1/admin/users/${id}/role`, { token: s.token, body: { role: r, password } }); assert.equal((await role(a.id, 'user', 'bad')).status, 403); assert.equal((await role(a.id, 'user')).status, 204); assert.equal((await call('GET', '/v1/admin/users', { token: a.token })).status, 401); assert.equal((await role(s.id, 'user')).status, 409);
  assert.equal((await call('DELETE', '/v1/me', { token: s.token, body: { password: PW } })).json.error, 'last_super_admin'); const code = (await call('POST', `/v1/admin/users/${u.id}/reset-code`, { token: s.token, body: {} })).json.code; assert.equal((await call('POST', '/v1/auth/reset', { body: { email: 'u@example.com', code, password: 'brand new pass' } })).status, 204);
  assert.equal((await call('POST', `/v1/admin/users/${u.id}/delete`, { token: s.token, body: { password: PW } })).status, 204); const l = (await call('GET', '/v1/admin/users?q=adm', { token: s.token })).json; assert.equal(l.total, 2); assert.equal((await call('GET', '/v1/admin/users?q=%25', { token: s.token })).json.total, 0); assert.doesNotMatch(JSON.stringify(l), /hash/);
  const log = (await call('GET', '/v1/admin/audit', { token: s.token })).json.rows.map((r: any) => r.action); for (const x of ['user.disable', 'user.enable', 'user.role', 'user.reset_code', 'user.delete']) assert.ok(log.includes(x), x); assert.doesNotMatch(JSON.stringify((await call('GET', '/v1/admin/audit', { token: s.token })).json), new RegExp(code)); await assert.rejects(db.query('DELETE FROM audit_log'), /append-only/); await assert.rejects(db.query(`UPDATE audit_log SET action = 'x'`), /append-only/);
});
test('ads settings: Super Admin with password, valid ids only', async () => {
  const s = await reg('root', 'super_admin'); const cfg = { enabled: true, testMode: true, placements: { more_bottom: true }, units: { android_banner: 'ca-app-pub-3940256099942544/6300978111' }, minIntervalSec: 300 }; const put = (a: object, password = PW) => call('PUT', '/v1/admin/ads', { token: s.token, body: { ads: a, password } });
  assert.equal((await put(cfg, 'bad')).status, 403); assert.equal((await put({ ...cfg, placements: { quran_reader: true } })).status, 400); assert.equal((await put({ ...cfg, units: { android_banner: 'x' } })).status, 400); assert.equal((await put(cfg)).status, 200); assert.equal((await call('GET', '/v1/content')).json.ads.enabled, true); assert.equal((await put({ ...cfg, enabled: false })).status, 200);
});
test('riwayat: nothing is published before a named review of the exact text', async () => {
  const live = async () => (await call('GET', '/v1/content')).json.riwayat; assert.deepEqual(await live(), { countries: ['DZ', 'MA', 'TN', 'LY', 'MR'], approved: {} });
  const s = await reg('root', 'super_admin'); const get = async () => (await call('GET', '/v1/admin/riwayat', { token: s.token })).json; const { sha } = (await get()).texts.warsh; const post = (b: object, path = 'approve') => call('POST', `/v1/admin/riwayat/warsh/${path}`, { token: s.token, body: b });
  const ok = { sha, reviewer: 'مختص', credential: 'إجازة في رواية ورش', note: 'النص كاملاً', password: PW };
  assert.equal((await post({ ...ok, reviewer: ' ' })).status, 400); assert.equal((await post({ ...ok, password: 'bad' })).status, 403); const other = await post({ ...ok, sha: 'a'.repeat(64) }); assert.deepEqual([other.status, other.json.error], [409, 'text_changed']); assert.deepEqual((await live()).approved, {});
  assert.equal((await post(ok)).status, 204); assert.deepEqual((await live()).approved, { warsh: sha }); assert.equal((await get()).texts.warsh.approval.reviewer, 'مختص'); assert.equal((await db.query(`SELECT detail FROM audit_log WHERE action = 'riwaya.approve' AND actor_id = $1`, [s.id])).rows[0].detail.reviewer, 'مختص');
  const c = (countries: string[]) => call('PUT', '/v1/admin/riwayat/countries', { token: s.token, body: { countries, password: PW } }); assert.equal((await c(['dz'])).status, 400); assert.equal((await c(['DZ', 'DZ'])).status, 400); assert.equal((await c(['DZ', 'MA', 'SN'])).status, 204); assert.deepEqual(await live(), { countries: ['DZ', 'MA', 'SN'], approved: { warsh: sha } });
  assert.equal((await post({ password: PW }, 'revoke')).status, 204); assert.deepEqual((await live()).approved, {});
});
test('reciters carry a verified riwaya, and Warsh ones are kept from older app versions', async () => {
  const { token } = await reg('ed', 'admin'); const put = (data: object, published = true, id = 'warsh/new') => call('PUT', `/v1/admin/content/reciter/${encodeURIComponent(id)}`, { token, body: { data, published } }); const r = { ar: 'قارئ', en: 'Reciter', riwaya: 'warsh', numbering: 'hafs' }; const verified = { by: 'مختص', note: 'استمع إلى الفاتحة' };
  assert.equal((await put({ ar: 'ا', en: 'A' })).status, 400); assert.equal((await put({ ...r, numbering: undefined })).status, 400); assert.equal((await put({ ...r, riwaya: 'hafs' })).status, 400); assert.equal((await put({ ...r, riwaya: 'qalun' })).status, 400);
  const no = await put(r); assert.deepEqual([no.status, no.json.error], [409, 'not_verified']); assert.equal((await put(r, false)).status, 200); assert.equal((await put({ ...r, verified })).status, 200); assert.equal((await put({ ar: 'ا', en: 'A', riwaya: 'hafs', verified }, true, 'h')).status, 200);
  const j = (await call('GET', '/v1/content')).json; assert.deepEqual(j.reciters.map((x: any) => x.id), ['h']); assert.deepEqual(j.warshReciters.map((x: any) => [x.id, x.riwaya, x.numbering, x.enabled]), [['warsh/new', 'warsh', 'hafs', true]]);
});
test('panel session uses an HttpOnly cookie and refuses ordinary users', async () => {
  await reg('u'); await reg('a', 'admin'); const h = { 'x-wirdan-admin': '1' }; const login = (email: string, headers = h as Record<string, string>) => call('POST', '/v1/admin/session', { body: { email, password: PW }, headers }); assert.equal((await login('u@example.com')).status, 403); assert.equal((await login('a@example.com', {})).status, 403);
  const r = await login('a@example.com'); assert.equal(r.status, 200); assert.equal(r.json.refresh, undefined); const c = String(r.headers['set-cookie']); assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Strict/); const cookie = c.split(';')[0]; const f = await call('POST', '/v1/admin/session/refresh', { headers: { ...h, cookie } }); assert.equal(f.status, 200); assert.equal((await call('GET', '/v1/admin/stats', { token: f.json.access })).json.days.length, 30);
  const c2 = String(f.headers['set-cookie']).split(';')[0]; assert.equal((await call('DELETE', '/v1/admin/session', { headers: { ...h, cookie: c2 } })).status, 204); assert.equal((await call('POST', '/v1/admin/session/refresh', { headers: { ...h, cookie: c2 } })).status, 401);
});
test('usage counters, error reports and retention', async () => {
  await call('POST', '/v1/events', { body: { screens: { '/reader/2': 3, '/reader/5': 2, '/evil<script>': 9 } } }); assert.deepEqual((await db.query('SELECT screen, count::int FROM usage_daily')).rows, [{ screen: '/reader', count: 5 }]); for (let i = 0; i < 2; i++) assert.equal((await call('POST', '/v1/errors', { body: { message: `bad ${i}`, stack: 'Error\n at x:1' } })).status, 204);
  const { token } = await reg('a', 'admin'); const e = (await call('GET', '/v1/admin/errors', { token })).json.rows; assert.equal(e.length, 1); assert.equal(e[0].count, 2); assert.equal((await call('POST', `/v1/admin/errors/${e[0].id}`, { token, body: { resolved: true } })).status, 204); await db.query(`UPDATE app_errors SET last_seen = now() - interval '91 days'`); await cleanup(db); assert.equal((await db.query('SELECT count(*)::int n FROM app_errors')).rows[0].n, 0);
});
test('public pages, CORS and safe failures', async () => {
  for (const p of ['/privacy', '/terms', '/sources', '/account-deletion']) for (const l of ['ar', 'fr', 'en']) { const r = await call('GET', `${p}?lang=${l}`); assert.equal(r.status, 200); assert.match(r.text, new RegExp(`lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"`)); assert.match(r.headers['content-security-policy'] as string, /default-src 'self'/); }
  assert.equal((await call('GET', '/health')).json.ok, true); assert.equal((await call('GET', '/v1/content', { headers: { origin: 'https://app.example' } })).headers['access-control-allow-origin'], 'https://app.example'); assert.equal((await call('GET', '/v1/content', { headers: { origin: 'https://evil.example' } })).headers['access-control-allow-origin'], undefined);
  assert.deepEqual((await call('GET', '/v1/nope')).json, { error: 'not_found' }); assert.equal((await call('POST', '/v1/auth/login', { raw: Buffer.from('{bad'), headers: { 'content-type': 'application/json' } })).status, 400);
});
test('the first Super Admin can be made at start-up, once only', async () => {
  assert.equal(await firstSuperAdmin(db, undefined, 'long enough 1'), false); await assert.rejects(firstSuperAdmin(db, 'first@example.com', 'short'));
  assert.equal(await firstSuperAdmin(db, 'first@example.com', 'long enough 1'), true); assert.equal(await firstSuperAdmin(db, 'second@example.com', 'long enough 1'), false);
  const r = await db.query(`SELECT email FROM users WHERE role = 'super_admin'`); assert.deepEqual(r.rows, [{ email: 'first@example.com' }]);
  assert.equal((await call('POST', '/v1/auth/login', { body: { email: 'first@example.com', password: 'long enough 1' } })).status, 200);
});
test('a forged X-Forwarded-For does not hide the client behind counted proxies', async () => {
  const two = await buildApp({ ...config, trustProxy: 2 }, db); two.get('/ip', async (r) => r.ip);
  const r = await two.inject({ url: '/ip', remoteAddress: '10.0.0.1', headers: { 'x-forwarded-for': '1.1.1.1, 203.0.113.9, 10.0.0.2' } }); assert.equal(r.body, '203.0.113.9'); await two.close();
});

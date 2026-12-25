import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { HttpError, parse, strict, type Me } from '../app.ts';
import { BUNDLED_IDS, bundled, QUESTIONS } from '../bank.ts';
import type { Q } from '../db.ts';
import { tx } from '../db.ts';
import { DEFAULT_COUNTRIES, riwayat, saveRiwayat, TEXTS, textSha } from '../riwayat.ts';
import { ads, approval, countries, itemId, KINDS, type Kind } from '../schemas.ts';
import { issueResetCode, verifyPassword } from '../security.ts';
import { guardLastSuper, reject, runDeletion } from '../deletion.ts';
import { checkLogin } from './account.ts';

const COOKIE = 'wirdan_admin';
const kind = z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]);
const sniff = (b: Buffer) => (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png' : b[0] === 255 && b[1] === 216 && b[2] === 255 ? 'image/jpeg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null);
const page = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1) }); const SIZE = 50;

export default async function (app: FastifyInstance) {
  const { db, tokens, auth, config, mail } = app.ctx;
  const audit = (c: Q, req: FastifyRequest, action: string, target: string, detail: object = {}) => c.query('INSERT INTO audit_log (actor_id, actor_email, action, target, detail, ip) VALUES ($1,$2,$3,$4,$5,$6)', [req.me.id, req.me.email, action, target, JSON.stringify(detail), req.ip]);
  const setCookie = (rep: FastifyReply, v: string) => rep.setCookie(COOKIE, v, { httpOnly: true, sameSite: 'strict', secure: config.production, path: '/v1/admin/session', maxAge: 12 * 3600 });
  const profile = (u: Me) => ({ id: u.id, email: u.email, name: u.name, role: u.role });
  /* The panel keeps its refresh token in an HttpOnly cookie; the custom header blocks cross-site forms. */
  const sameSite = async (req: FastifyRequest) => { if (req.headers['x-wirdan-admin'] !== '1') throw new HttpError(403, 'forbidden'); };
  app.post('/session', { ...strict(), onRequest: sameSite }, async (req, rep) => { const b = parse(z.object({ email: z.string().max(200).toLowerCase(), password: z.string().max(200) }), req.body); const u = await checkLogin(db, b.email, b.password); if (u.role === 'user') throw new HttpError(403, 'forbidden'); const t = await tokens.open(db, u.id, u.token_version); req.me = u; await audit(db, req, 'session.open', u.id); setCookie(rep, t.refresh); return { access: t.access, user: profile(u) }; });
  app.post('/session/refresh', { ...strict(60), onRequest: sameSite }, async (req, rep) => { const old = req.cookies[COOKIE]; const t = old ? await tokens.rotate(db, old) : null; const u = t && (await db.query('SELECT * FROM users WHERE id = $1', [t.userId])).rows[0]; if (!t || !u || u.role === 'user') throw new HttpError(401, 'unauthorized'); setCookie(rep, t.refresh); return { access: t.access, user: profile(u) }; });
  app.delete('/session', { onRequest: sameSite }, async (req, rep) => { const old = req.cookies[COOKIE]; if (old) await tokens.close(db, old); return rep.clearCookie(COOKIE, { path: '/v1/admin/session' }).code(204).send(); });

  app.register(async (a) => {
    a.addHook('onRequest', auth('admin')); const superOnly = { onRequest: auth('super_admin') };
    /** Sensitive operations ask for the password again. */
    const confirm = async (req: FastifyRequest, pw: string) => { if (!(await verifyPassword(pw, req.me.password_hash))) throw new HttpError(403, 'invalid_credentials'); };

    a.get('/stats', async () => {
      const one = async (q: string) => (await db.query(q)).rows; const [t] = await one(`SELECT (SELECT count(*) FROM users)::int users, (SELECT count(*) FROM users WHERE last_seen > now() - interval '7 days')::int active, (SELECT count(*) FROM users WHERE created_at > now() - interval '7 days')::int new, (SELECT count(*) FROM quiz_results)::int quizzes, (SELECT count(*) FROM app_errors WHERE NOT resolved)::int errors, (SELECT count(*) FROM user_data)::int synced`);
      return { ...t, days: await one(`SELECT to_char(d, 'YYYY-MM-DD') "day", coalesce((SELECT sum(count) FROM usage_daily WHERE usage_daily.day = d::date), 0)::int views, (SELECT count(*) FROM users WHERE (created_at AT TIME ZONE 'utc')::date = d::date)::int signups FROM generate_series((now() AT TIME ZONE 'utc')::date - 29, (now() AT TIME ZONE 'utc')::date, interval '1 day') d ORDER BY 1`), screens: await one(`SELECT screen, sum(count)::int count FROM usage_daily WHERE day > (now() AT TIME ZONE 'utc')::date - 30 GROUP BY 1 ORDER BY 2 DESC LIMIT 12`), modes: await one('SELECT mode, count(*)::int count, round(100.0 * sum(correct) / nullif(sum(total), 0))::int accuracy FROM quiz_results GROUP BY 1 ORDER BY 2 DESC') };
    });
    a.get('/users', async (req) => {
      const q = parse(page.extend({ q: z.string().trim().max(100).default(''), role: z.enum(['', 'user', 'admin', 'super_admin']).default('') }), req.query); const like = `%${q.q.replace(/[\\%_]/g, '\\$&')}%`;
      const r = await db.query(`SELECT id, email, name, role, disabled, created_at, last_seen, count(*) OVER ()::int total FROM users WHERE ($1 = '%%' OR email ILIKE $1 OR name ILIKE $1) AND ($2 = '' OR role = $2) ORDER BY created_at DESC, id LIMIT ${SIZE} OFFSET $3`, [like, q.role, (q.page - 1) * SIZE]); return { total: r.rows[0]?.total ?? 0, size: SIZE, rows: r.rows.map(({ total: _t, ...u }) => u) };
    });
    /** Admins manage ordinary users only; staff accounts belong to Super Admins. */
    const target = async (c: Q, req: FastifyRequest) => { const id = parse(z.uuid(), (req.params as any).id); const u = (await c.query('SELECT id, role, disabled FROM users WHERE id = $1 FOR UPDATE', [id])).rows[0]; if (!u) throw new HttpError(404, 'not_found'); if (u.id === req.me.id) throw new HttpError(409, 'own_account'); if (u.role !== 'user' && req.me.role !== 'super_admin') throw new HttpError(403, 'forbidden'); return u; };
    a.post('/users/:id/status', async (req, rep) => { const b = parse(z.object({ disabled: z.boolean() }), req.body); await tx(db, async (c) => { const u = await target(c, req); if (b.disabled) await guardLastSuper(c, u.id); await c.query('UPDATE users SET disabled = $2, token_version = token_version + 1 WHERE id = $1', [u.id, b.disabled]); await c.query('DELETE FROM sessions WHERE user_id = $1', [u.id]); await audit(c, req, b.disabled ? 'user.disable' : 'user.enable', u.id); }); return rep.code(204).send(); });
    a.post('/users/:id/reset-code', strict(), async (req) => tx(db, async (c) => { const u = await target(c, req); await audit(c, req, 'user.reset_code', u.id); return { code: await issueResetCode(c, u.id), minutes: 30 }; }));
    a.post('/users/:id/role', { ...strict(), ...superOnly }, async (req, rep) => { const b = parse(z.object({ role: z.enum(['user', 'admin', 'super_admin']), password: z.string().max(200) }), req.body); await confirm(req, b.password); await tx(db, async (c) => { const u = await target(c, req); if (b.role !== 'super_admin') await guardLastSuper(c, u.id); await c.query('UPDATE users SET role = $2, token_version = token_version + 1 WHERE id = $1', [u.id, b.role]); await audit(c, req, 'user.role', u.id, { from: u.role, to: b.role }); }); return rep.code(204).send(); });
    a.post('/users/:id/delete', { ...strict(), ...superOnly }, async (req, rep) => { const b = parse(z.object({ password: z.string().max(200) }), req.body); await confirm(req, b.password); await tx(db, async (c) => { const u = await target(c, req); await guardLastSuper(c, u.id); await c.query('DELETE FROM users WHERE id = $1', [u.id]); await audit(c, req, 'user.delete', u.id, { role: u.role }); }); return rep.code(204).send(); });

    a.get('/deletions', async (req) => { const q = parse(page.extend({ status: z.enum(['', 'pending', 'processing', 'completed', 'rejected']).default('') }), req.query); const r = await db.query(`SELECT id, ref, email, user_id IS NOT NULL "exists", source, method, status, reason, created_at, closed_at, count(*) OVER ()::int total FROM deletion_requests WHERE $1 = '' OR status = $1 ORDER BY status = 'pending' DESC, created_at DESC LIMIT ${SIZE} OFFSET $2`, [q.status, (q.page - 1) * SIZE]); return { total: r.rows[0]?.total ?? 0, size: SIZE, rows: r.rows.map(({ total: _t, ...x }) => x) }; });
    /** Only after the owner has been verified by hand, e.g. by a message from the registered address. */
    a.post('/deletions/:id/approve', { ...strict(), ...superOnly }, async (req) => { const id = parse(z.uuid(), (req.params as any).id); const b = parse(z.object({ password: z.string().max(200) }), req.body); await confirm(req, b.password); const done = await runDeletion(db, id, 'manual', mail, (e) => req.log.error(e)); await audit(db, req, 'deletion.approve', done.ref); return done; });
    a.post('/deletions/:id/reject', superOnly, async (req, rep) => { const id = parse(z.uuid(), (req.params as any).id); await tx(db, async (c) => { await reject(c, id, 'not_verified'); await audit(c, req, 'deletion.reject', id); }); return rep.code(204).send(); });

    a.get('/content/:kind', async (req) => {
      const k = parse(kind, (req.params as any).kind); const rows = (await db.query('SELECT id, data, published, updated_at FROM content WHERE kind = $1 ORDER BY updated_at DESC, id', [k])).rows as { id: string; data: object; published: boolean; bundled?: boolean; edited?: boolean }[];
      if (k !== 'question') return { rows }; const m = new Map(rows.map((r) => [r.id, r]));
      return { rows: [...rows.map((r) => ({ ...r, bundled: BUNDLED_IDS.has(r.id), edited: true })), ...QUESTIONS.filter((q) => !m.has(q.id)).map(({ id, ...data }) => ({ id, data, published: true, bundled: true, edited: false }))] };
    });
    a.put('/content/:kind/:id', { bodyLimit: 512 * 1024 }, async (req) => {
      const p = parse(z.object({ kind, id: itemId }), req.params); const b = parse(z.object({ data: z.unknown(), published: z.boolean() }), req.body); const data = parse(KINDS[p.kind] as z.ZodType<object>, b.data);
      if (p.kind === 'reciter' && b.published && !('verified' in data)) throw new HttpError(409, 'not_verified');
      return tx(db, async (c) => { const old = (await c.query('SELECT published FROM content WHERE kind = $1 AND id = $2', [p.kind, p.id])).rows[0]; await c.query(`INSERT INTO content (kind, id, data, published, published_at, updated_by) VALUES ($1,$2,$3,$4, CASE WHEN $4 THEN now() END, $5) ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data, published = excluded.published, published_at = coalesce(content.published_at, excluded.published_at), updated_at = now(), updated_by = excluded.updated_by`, [p.kind, p.id, JSON.stringify(data), b.published, req.me.id]); await audit(c, req, `${p.kind}.${old ? 'update' : 'create'}`, p.id, { published: b.published }); return { id: p.id }; });
    });
    a.delete('/content/:kind/:id', async (req, rep) => { const p = parse(z.object({ kind, id: itemId }), req.params); await tx(db, async (c) => { if (!(await c.query('DELETE FROM content WHERE kind = $1 AND id = $2', [p.kind, p.id])).rowCount) throw new HttpError(404, 'not_found'); await audit(c, req, `${p.kind}.delete`, p.id); }); return rep.code(204).send(); });
    a.addContentTypeParser(['image/png', 'image/jpeg', 'image/webp'], { parseAs: 'buffer', bodyLimit: 3 * 1024 * 1024 }, (_r, body, done) => done(null, body));
    a.post('/media', { bodyLimit: 3 * 1024 * 1024 }, async (req, rep) => { const b = req.body; const mime = Buffer.isBuffer(b) ? sniff(b) : null; if (!mime) throw new HttpError(415, 'invalid_image'); const { id } = (await db.query('INSERT INTO media (mime, bytes, created_by) VALUES ($1,$2,$3) RETURNING id', [mime, b, req.me.id])).rows[0]; await audit(db, req, 'media.upload', id, { mime, bytes: (b as Buffer).length }); return rep.code(201).send({ url: `/media/${id}` }); });

    a.get('/ads', async () => (await db.query(`SELECT value FROM settings WHERE key = 'ads'`)).rows[0].value);
    a.put('/ads', { ...strict(), ...superOnly }, async (req) => { const b = parse(z.object({ ads, password: z.string().max(200) }), req.body); await confirm(req, b.password); return tx(db, async (c) => { await c.query(`UPDATE settings SET value = $1, updated_at = now() WHERE key = 'ads'`, [JSON.stringify(b.ads)]); await audit(c, req, 'ads.update', 'ads', { enabled: b.ads.enabled, testMode: b.ads.testMode }); return b.ads; }); });
    a.get('/riwayat', async () => { const s = await riwayat(db); const show = (id: 'hafs' | 'warsh') => { const sha = textSha(id); const ok = id === 'warsh' ? s.approvals.warsh : undefined; return { ...TEXTS[id], sha, approval: ok?.sha === sha ? ok : null }; }; return { texts: { hafs: show('hafs'), warsh: show('warsh') }, countries: s.countries, defaults: DEFAULT_COUNTRIES }; });
    a.put('/riwayat/countries', { ...strict(), ...superOnly }, async (req, rep) => { const b = parse(z.object({ countries, password: z.string().max(200) }).strict(), req.body); await confirm(req, b.password); await tx(db, async (c) => { await saveRiwayat(c, { ...(await riwayat(c)), countries: b.countries }); await audit(c, req, 'riwaya.countries', 'warsh', { countries: b.countries.join(' ') }); }); return rep.code(204).send(); });
    /** The only way to show a new Quran text to users: a Super Admin, the password, the reviewer's name, and the exact fingerprint that was reviewed. */
    a.post('/riwayat/warsh/approve', { ...strict(), ...superOnly }, async (req, rep) => { const { password, ...b } = parse(approval, req.body); await confirm(req, password); if (b.sha !== textSha('warsh')) throw new HttpError(409, 'text_changed'); await tx(db, async (c) => { await saveRiwayat(c, { ...(await riwayat(c)), approvals: { warsh: { ...b, at: new Date().toISOString(), by: req.me.id } } }); await audit(c, req, 'riwaya.approve', 'warsh', b); }); return rep.code(204).send(); });
    a.post('/riwayat/warsh/revoke', { ...strict(), ...superOnly }, async (req, rep) => { const b = parse(z.object({ password: z.string().max(200) }).strict(), req.body); await confirm(req, b.password); await tx(db, async (c) => { await saveRiwayat(c, { ...(await riwayat(c)), approvals: {} }); await audit(c, req, 'riwaya.revoke', 'warsh'); }); return rep.code(204).send(); });
    a.get('/errors', async () => ({ rows: (await db.query('SELECT id, source, message, stack, screen, count, resolved, first_seen, last_seen FROM app_errors ORDER BY resolved, last_seen DESC LIMIT 200')).rows }));
    a.post('/errors/:id', async (req, rep) => { const b = parse(z.object({ resolved: z.boolean() }), req.body); const id = parse(z.uuid(), (req.params as any).id); if (!(await db.query('UPDATE app_errors SET resolved = $2 WHERE id = $1', [id, b.resolved])).rowCount) throw new HttpError(404, 'not_found'); await audit(db, req, b.resolved ? 'error.resolve' : 'error.reopen', id); return rep.code(204).send(); });
    a.get('/audit', superOnly, async (req) => { const q = parse(page, req.query); const r = await db.query(`SELECT id, at, actor_email, action, target, detail, ip, count(*) OVER ()::int total FROM audit_log ORDER BY id DESC LIMIT ${SIZE} OFFSET $1`, [(q.page - 1) * SIZE]); return { total: r.rows[0]?.total ?? 0, size: SIZE, rows: r.rows.map(({ total: _t, ...x }) => x) }; });
    /** The sacred text is read-only by design: the panel shows its fingerprint and offers no way to edit it. */
    a.get('/sources', async () => ({ checksums: bundled('checksums.json'), sources: bundled('legal.json').sources }));
  });
}

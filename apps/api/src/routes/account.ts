import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HttpError, parse, strict, type Me } from '../app.ts';
import type { Q } from '../db.ts';
import { tx } from '../db.ts';
import { confirmRequest, deleteVerified, openRequest } from '../deletion.ts';
import { email, password, personName } from '../schemas.ts';
import { DUMMY, hashPassword, issueResetCode, sha, verifyPassword } from '../security.ts';

const userOut = (u: Pick<Me, 'id' | 'email' | 'name' | 'show_on_board'>) => ({ id: u.id, email: u.email, name: u.name, showOnBoard: u.show_on_board });
/* Failed attempts per account, on top of the per-address limit. Held in memory: one API instance is assumed. */
const fails = new Map<string, { n: number; until: number }>(); const MAX = 10, WINDOW = 15 * 60_000;
export async function checkLogin(db: Q, mail: string, pw: string, o: { disabledToo?: boolean } = {}) {
  const now = Date.now(); const f = fails.get(mail); if (f && f.until > now && f.n >= MAX) throw new HttpError(429, 'rate_limited');
  const u = (await db.query('SELECT * FROM users WHERE email = $1', [mail])).rows[0]; const ok = await verifyPassword(pw, u?.password_hash ?? DUMMY);
  if (!u || !ok) { if (fails.size > 10_000) for (const [k, v] of fails) if (v.until < now) fails.delete(k); fails.set(mail, f && f.until > now ? { n: f.n + 1, until: f.until } : { n: 1, until: now + WINDOW }); throw new HttpError(401, 'invalid_credentials'); }
  if (u.disabled && !o.disabledToo) throw new HttpError(403, 'account_disabled');
  fails.delete(mail); return u as Me;
}
export async function setPassword(c: Q, id: string, pw: string) { const r = await c.query('UPDATE users SET password_hash = $2, token_version = token_version + 1 WHERE id = $1 RETURNING token_version', [id, await hashPassword(pw)]); await c.query('DELETE FROM sessions WHERE user_id = $1', [id]); await c.query('DELETE FROM reset_codes WHERE user_id = $1', [id]); return r.rows[0].token_version as number; }

export default async function (app: FastifyInstance) {
  const { db, tokens, auth, mail } = app.ctx; const refreshBody = z.object({ refresh: z.string().min(20).max(200) });
  app.post('/auth/register', strict(), async (req, rep) => {
    const b = parse(z.object({ email, password, name: personName.optional() }), req.body); const hash = await hashPassword(b.password);
    const u = (await db.query('INSERT INTO users (email, name, password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING *', [b.email, b.name ?? 'WIRDAN', hash])).rows[0]; if (!u) throw new HttpError(409, 'email_taken');
    return rep.code(201).send({ user: userOut(u), ...(await tokens.open(db, u.id, u.token_version)) });
  });
  app.post('/auth/login', strict(), async (req) => { const b = parse(z.object({ email, password: z.string().max(200) }), req.body); const u = await checkLogin(db, b.email, b.password); await db.query('UPDATE users SET last_seen = now() WHERE id = $1', [u.id]); return { user: userOut(u), ...(await tokens.open(db, u.id, u.token_version)) }; });
  app.post('/auth/refresh', strict(60), async (req) => { const t = await tokens.rotate(db, parse(refreshBody, req.body).refresh); if (!t) throw new HttpError(401, 'unauthorized'); return { access: t.access, refresh: t.refresh }; });
  app.post('/auth/logout', async (req, rep) => { await tokens.close(db, parse(refreshBody, req.body).refresh); return rep.code(204).send(); });
  app.post('/auth/forgot', strict(5), async (req, rep) => {
    const b = parse(z.object({ email }), req.body); if (!mail) throw new HttpError(503, 'email_not_configured');
    // Answered before the lookup, so neither content nor timing reveals whether the account exists.
    void (async () => { const u = (await db.query('SELECT id FROM users WHERE email = $1 AND NOT disabled', [b.email])).rows[0]; if (u) await mail.resetCode(b.email, await issueResetCode(db, u.id)); })().catch((e) => req.log.error(e));
    return rep.code(204).send();
  });
  app.post('/auth/reset', strict(5), async (req, rep) => {
    const b = parse(z.object({ email, code: z.string().trim().toUpperCase().max(20), password }), req.body);
    // The attempt is counted in its own statement, so a failure cannot roll it back.
    const r = (await db.query(`UPDATE reset_codes r SET attempts = attempts + 1 FROM users u WHERE u.id = r.user_id AND u.email = $1 AND NOT u.disabled AND r.attempts < 5 AND r.expires_at > now() RETURNING r.user_id, r.code_hash`, [b.email])).rows[0];
    if (!r || r.code_hash !== sha(b.code)) throw new HttpError(400, 'invalid_code');
    await tx(db, (c) => setPassword(c, r.user_id, b.password)); fails.delete(b.email); return rep.code(204).send();
  });

  /* Account deletion from the website: with the password at once; otherwise with a code by email, or a check by a Super Admin. */
  const lang = z.enum(['ar', 'fr', 'en']); const ref = z.string().trim().toUpperCase().regex(/^[2-9A-Z]{10}$/);
  app.post('/deletion-requests', strict(5), async (req, rep) => {
    const b = parse(z.object({ email, password: z.string().min(1).max(200).optional(), confirm: z.literal(true), lang: lang.default('ar') }).strict(), req.body); const log = (e: unknown) => req.log.error(e);
    // A suspended account can still be deleted by its owner.
    if (b.password) return deleteVerified(db, await checkLogin(db, b.email, b.password, { disabledToo: true }), 'web', b.lang, mail, log);
    return rep.code(202).send(await openRequest(db, b.email, b.lang, mail, log));
  });
  app.post('/deletion-requests/:ref/confirm', strict(5), async (req) => confirmRequest(db, parse(ref, (req.params as any).ref), parse(z.object({ code: z.string().trim().toUpperCase().max(20) }), req.body).code, mail, (e) => req.log.error(e)));
  app.get('/deletion-requests/:ref', strict(30), async (req) => { const r = (await db.query('SELECT ref, status, reason, created_at, closed_at FROM deletion_requests WHERE ref = $1', [parse(ref, (req.params as any).ref)])).rows[0]; if (!r) throw new HttpError(404, 'not_found'); return { ref: r.ref, status: r.status, reason: r.reason === 'no_account' ? 'not_verified' : r.reason, createdAt: r.created_at, closedAt: r.closed_at }; });

  app.register(async (a) => {
    a.addHook('onRequest', auth());
    a.get('/me', async (req) => ({ user: userOut(req.me) }));
    a.patch('/me', async (req) => { const b = parse(z.object({ name: personName.optional(), showOnBoard: z.boolean().optional() }).strict(), req.body); return { user: userOut((await db.query('UPDATE users SET name = coalesce($2, name), show_on_board = coalesce($3, show_on_board) WHERE id = $1 RETURNING *', [req.me.id, b.name ?? null, b.showOnBoard ?? null])).rows[0]) }; });
    a.post('/me/password', strict(), async (req) => { const b = parse(z.object({ current: z.string().max(200), password }), req.body); if (!(await verifyPassword(b.current, req.me.password_hash))) throw new HttpError(403, 'invalid_credentials'); return tx(db, async (c) => tokens.open(c, req.me.id, await setPassword(c, req.me.id, b.password))); });
    a.delete('/me', strict(), async (req) => { const b = parse(z.object({ password: z.string().max(200), lang: lang.default('ar') }), req.body); if (!(await verifyPassword(b.password, req.me.password_hash))) throw new HttpError(403, 'invalid_credentials'); return deleteVerified(db, req.me, 'app', b.lang, mail, (e) => req.log.error(e)); });
    a.get('/sync', async (req) => (await db.query('SELECT version, data FROM user_data WHERE user_id = $1', [req.me.id])).rows[0] ?? { version: 0, data: null });
    a.put('/sync', { bodyLimit: 1024 * 1024 }, async (req) => {
      const b = parse(z.object({ baseVersion: z.int().min(0), data: z.record(z.string(), z.unknown()) }), req.body); const data = JSON.stringify(b.data);
      const r = b.baseVersion === 0 ? await db.query('INSERT INTO user_data (user_id, version, data) VALUES ($1, 1, $2) ON CONFLICT DO NOTHING RETURNING version', [req.me.id, data]) : await db.query('UPDATE user_data SET version = version + 1, data = $2, updated_at = now() WHERE user_id = $1 AND version = $3 RETURNING version', [req.me.id, data, b.baseVersion]);
      if (!r.rows[0]) throw new HttpError(409, 'conflict'); return { version: r.rows[0].version };
    });
  });
}

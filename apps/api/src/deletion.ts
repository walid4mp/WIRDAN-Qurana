import { HttpError } from './app.ts';
import type { Db, Q } from './db.ts';
import { tx } from './db.ts';
import type { Mailer } from './mail.ts';
import { randomCode, sha } from './security.ts';

export type Lang = 'ar' | 'fr' | 'en';
export type Method = 'password' | 'code' | 'manual';
export const CODE_MINUTES = 30, PENDING_DAYS = 30, KEEP_DAYS = 365;

/** The platform must never be left without an active Super Admin. */
export async function guardLastSuper(c: Q, id: string) {
  const s = (await c.query(`SELECT id FROM users WHERE role = 'super_admin' AND NOT disabled ORDER BY id FOR UPDATE`)).rows; if (s.length === 1 && s[0].id === id) throw new HttpError(409, 'last_super_admin');
}
const close = (c: Q, id: string, status: 'completed' | 'rejected', reason: string | null = null) => c.query(`UPDATE deletion_requests SET status = $2, reason = $3, email = NULL, user_id = NULL, code_hash = NULL, updated_at = now(), closed_at = now() WHERE id = $1`, [id, status, reason]);

/**
 * Deletes the account of a request whose owner has been verified. "processing" is saved first, so a crash half-way
 * leaves a trace that cleanup() picks up again; the deletion itself is one transaction, and cascades end every session.
 */
export async function runDeletion(db: Db, id: string, method: Method, mail: Mailer | null, onMailError: (e: unknown) => void = () => {}) {
  const r = (await db.query(`UPDATE deletion_requests SET status = 'processing', method = $2, updated_at = now() WHERE id = $1 AND status IN ('pending', 'processing') RETURNING ref, email, user_id, lang`, [id, method])).rows[0];
  if (!r) throw new HttpError(409, 'request_closed');
  if (!r.user_id) { await close(db, id, 'rejected', 'no_account'); throw new HttpError(404, 'not_found'); }
  try { await tx(db, async (c) => { await guardLastSuper(c, r.user_id); await c.query('DELETE FROM users WHERE id = $1', [r.user_id]); await close(c, id, 'completed'); }); }
  catch (e) { if (e instanceof HttpError) await close(db, id, 'rejected', e.code); throw e; }
  if (mail && r.email) void mail.deletionDone(r.email, r.ref, r.lang).catch(onMailError);
  return { ref: r.ref as string, status: 'completed' as const };
}
/** Opened by someone who has just proven the password. */
export async function deleteVerified(db: Db, u: { id: string; email: string }, source: 'app' | 'web', lang: Lang, mail: Mailer | null, onMailError?: (e: unknown) => void) {
  const { id } = (await db.query('INSERT INTO deletion_requests (ref, user_id, email, lang, source) VALUES ($1,$2,$3,$4,$5) RETURNING id', [randomCode(), u.id, u.email, lang, source])).rows[0]; return runDeletion(db, id, 'password', mail, onMailError);
}
/** Opened without a password. The answer is the same whether or not the account exists. */
export async function openRequest(db: Db, email: string, lang: Lang, mail: Mailer | null, onMailError: (e: unknown) => void) {
  const ref = randomCode(), code = randomCode();
  const made = await tx(db, async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [email]);
    if ((await c.query(`SELECT 1 FROM deletion_requests WHERE email = $1 AND status = 'pending' AND created_at > now() - interval '10 minutes'`, [email])).rowCount) return null;
    // A newer request replaces the older one, whose code stops working.
    for (const o of (await c.query(`SELECT id FROM deletion_requests WHERE email = $1 AND status = 'pending'`, [email])).rows) await close(c, o.id, 'rejected', 'replaced');
    return (await c.query('INSERT INTO deletion_requests (ref, user_id, email, lang, source, code_hash) VALUES ($1, (SELECT id FROM users WHERE email = $2), $2, $3, $4, $5) RETURNING user_id', [ref, email, lang, 'web', mail ? sha(code) : null])).rows[0];
  });
  if (!made) throw new HttpError(429, 'already_requested');
  if (mail && made.user_id) void mail.deletionCode(email, code, ref, lang).catch(onMailError);
  return { ref, status: 'pending' as const, codeSent: !!mail };
}
export async function confirmRequest(db: Db, ref: string, code: string, mail: Mailer | null, onMailError: (e: unknown) => void) {
  // The attempt is counted in its own statement, so a failure cannot roll it back.
  const r = (await db.query(`UPDATE deletion_requests SET attempts = attempts + 1 WHERE ref = $1 AND status = 'pending' AND code_hash IS NOT NULL AND attempts < 5 AND created_at > now() - make_interval(mins => $2) RETURNING id, code_hash, user_id`, [ref, CODE_MINUTES])).rows[0];
  if (!r || !r.user_id || r.code_hash !== sha(code)) throw new HttpError(400, 'invalid_code');
  return runDeletion(db, r.id, 'code', mail, onMailError);
}
export async function reject(c: Q, id: string, reason: string) { if (!(await c.query(`SELECT 1 FROM deletion_requests WHERE id = $1 AND status = 'pending' FOR UPDATE`, [id])).rowCount) throw new HttpError(409, 'request_closed'); await close(c, id, 'rejected', reason); }
/** Finishes interrupted deletions, expires unverified requests and drops old closed rows. */
export async function tidyDeletions(db: Db, mail: Mailer | null = null) {
  for (const r of (await db.query(`SELECT id, method FROM deletion_requests WHERE status = 'processing' AND updated_at < now() - interval '2 minutes'`)).rows) await runDeletion(db, r.id, r.method ?? 'manual', mail).catch(() => {});
  await db.query(`UPDATE deletion_requests SET status = 'rejected', reason = 'expired', email = NULL, user_id = NULL, code_hash = NULL, updated_at = now(), closed_at = now() WHERE status = 'pending' AND created_at < now() - make_interval(days => $1)`, [PENDING_DAYS]);
  await db.query(`DELETE FROM deletion_requests WHERE closed_at < now() - make_interval(days => $1)`, [KEEP_DAYS]);
}

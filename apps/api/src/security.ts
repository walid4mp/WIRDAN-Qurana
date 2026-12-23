import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import type { Db, Q } from './db.ts';
import { tx } from './db.ts';
const N = 2 ** 15, R = 8, P = 1;
const derive = (pw: string, salt: Buffer, n = N, r = R, p = P) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize('NFKC'), salt, 64, { N: n, r, p, maxmem: 128 * n * r * 2 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `scrypt$${N}$${R}$${P}$${salt.toString('base64url')}$${(await derive(pw, salt)).toString('base64url')}`; }
export async function verifyPassword(pw: string, stored: string) { const [, n, r, p, salt, hash] = stored.split('$'); const h = Buffer.from(hash, 'base64url'); const k = await derive(pw, Buffer.from(salt, 'base64url'), +n, +r, +p); return h.length === k.length && timingSafeEqual(h, k); }
/** Compared against when the email is unknown, so timing does not reveal which emails exist. */
export const DUMMY = await hashPassword(randomUUID());
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const REFRESH_DAYS = 60;
export class Tokens {
  private key: Uint8Array; constructor(secret: string) { this.key = new TextEncoder().encode(secret); }
  access(userId: string, version: number) { return new SignJWT({ v: version }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId).setIssuer('wirdan').setAudience('wirdan-api').setIssuedAt().setExpirationTime('15m').sign(this.key); }
  async verify(token: string) { try { const { payload: p } = await jwtVerify(token, this.key, { algorithms: ['HS256'], issuer: 'wirdan', audience: 'wirdan-api' }); return p.sub ? { id: p.sub, version: p.v as number } : null; } catch { return null; } }
  async open(db: Q, userId: string, version: number, family: string = randomUUID()) { const refresh = randomBytes(32).toString('base64url'); await db.query(`INSERT INTO sessions (user_id, family, token_hash, expires_at) VALUES ($1, $2, $3, now() + make_interval(days => $4))`, [userId, family, sha(refresh), REFRESH_DAYS]); return { access: await this.access(userId, version), refresh }; }
  /** Rotation with reuse detection: presenting a spent token revokes the whole family. */
  async rotate(db: Db, refresh: string) {
    return tx(db, async (c) => {
      const s = (await c.query('SELECT s.*, u.disabled, u.token_version FROM sessions s JOIN users u ON u.id = s.user_id WHERE token_hash = $1 FOR UPDATE OF s', [sha(refresh)])).rows[0];
      if (!s || s.expires_at < new Date() || s.disabled) return null;
      if (s.used_at) { if (Date.now() - +s.used_at > 30_000) await c.query('DELETE FROM sessions WHERE family = $1', [s.family]); return null; }
      await c.query('UPDATE sessions SET used_at = now() WHERE id = $1', [s.id]); await c.query('UPDATE users SET last_seen = now() WHERE id = $1', [s.user_id]);
      return { userId: s.user_id as string, ...(await this.open(c, s.user_id, s.token_version, s.family)) };
    });
  }
  async close(db: Q, refresh: string) { await db.query('DELETE FROM sessions WHERE family = (SELECT family FROM sessions WHERE token_hash = $1)', [sha(refresh)]); }
}
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const randomCode = (n = 10) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export async function issueResetCode(db: Q, userId: string) { const code = randomCode(); await db.query(`INSERT INTO reset_codes (user_id, code_hash, expires_at) VALUES ($1, $2, now() + interval '30 minutes') ON CONFLICT (user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`, [userId, sha(code)]); return code; }

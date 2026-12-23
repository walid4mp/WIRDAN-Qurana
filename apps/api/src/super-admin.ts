import type { Db } from './db.ts';
import { email, password } from './schemas.ts';
import { hashPassword } from './security.ts';
/** Creates the account, or promotes it and resets its password. */
export async function putSuperAdmin(db: Db, rawEmail: unknown, rawPassword: unknown, by: string) {
  const mail = email.parse(rawEmail); const hash = await hashPassword(password.parse(rawPassword));
  await db.query(`INSERT INTO users (email, name, password_hash, role) VALUES ($1, 'Super Admin', $2, 'super_admin') ON CONFLICT (email) DO UPDATE SET role = 'super_admin', password_hash = excluded.password_hash, disabled = false, token_version = users.token_version + 1`, [mail, hash]);
  await db.query(`INSERT INTO audit_log (actor_email, action, target) VALUES ($2, 'super_admin.create', (SELECT id::text FROM users WHERE email = $1))`, [mail, by]);
}
/** For hosts without a shell: at start-up, ADMIN_EMAIL and ADMIN_PASSWORD create the first Super Admin. Ignored once one exists. */
export async function firstSuperAdmin(db: Db, rawEmail?: string, rawPassword?: string) {
  if (!rawEmail || !rawPassword) return false;
  if ((await db.query(`SELECT 1 FROM users WHERE role = 'super_admin' LIMIT 1`)).rowCount) return false;
  await putSuperAdmin(db, rawEmail, rawPassword, 'server start'); return true;
}

/* Creates or promotes the first Super Admin. Reads ADMIN_EMAIL and ADMIN_PASSWORD so nothing secret lands in the repository. */
import { loadConfig } from './config.ts';
import { connect } from './db.ts';
import { migrate } from './migrate.ts';
import { email, password } from './schemas.ts';
import { hashPassword } from './security.ts';
const config = loadConfig(); const mail = email.parse(process.env.ADMIN_EMAIL); const pw = password.parse(process.env.ADMIN_PASSWORD); const db = connect(config.databaseUrl, config.databaseSsl);
await migrate(db);
await db.query(`INSERT INTO users (email, name, password_hash, role) VALUES ($1, 'Super Admin', $2, 'super_admin') ON CONFLICT (email) DO UPDATE SET role = 'super_admin', password_hash = excluded.password_hash, disabled = false, token_version = users.token_version + 1`, [mail, await hashPassword(pw)]);
await db.query(`INSERT INTO audit_log (actor_email, action, target) VALUES ('command line', 'super_admin.create', (SELECT id::text FROM users WHERE email = $1))`, [mail]);
console.log('Super Admin is ready.'); await db.end();

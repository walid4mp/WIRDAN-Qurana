import { buildApp, cleanup } from './app.ts';
import { loadConfig } from './config.ts';
import { connect } from './db.ts';
import { migrate } from './migrate.ts';
import { firstSuperAdmin } from './super-admin.ts';
const config = loadConfig(); const db = connect(config.databaseUrl, config.databaseSsl); db.on('error', (e) => console.error('database', e.message));
await migrate(db);
// A mistyped address or short password must not keep the whole service down.
await firstSuperAdmin(db, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD).then((made) => { if (made) console.log('First Super Admin created. ADMIN_PASSWORD can be removed now.'); }, () => console.error('ADMIN_EMAIL or ADMIN_PASSWORD is not valid (password: 10 characters or more). No Super Admin was created.'));
const app = await buildApp(config, db, { logger: true });
const tidy = () => cleanup(db, app.ctx.mail).catch((e) => app.log.error(e)); void tidy(); const timer = setInterval(tidy, 6 * 3600_000);
await app.listen({ port: config.port, host: config.host });
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, async () => { clearInterval(timer); await app.close(); await db.end(); process.exit(0); });

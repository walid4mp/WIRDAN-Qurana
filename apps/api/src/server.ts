import { buildApp, cleanup } from './app.ts';
import { loadConfig } from './config.ts';
import { connect } from './db.ts';
import { migrate } from './migrate.ts';
const config = loadConfig(); const db = connect(config.databaseUrl, config.databaseSsl); db.on('error', (e) => console.error('database', e.message));
await migrate(db); const app = await buildApp(config, db, { logger: true });
const tidy = () => cleanup(db).catch((e) => app.log.error(e)); void tidy(); const timer = setInterval(tidy, 6 * 3600_000);
await app.listen({ port: config.port, host: config.host });
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, async () => { clearInterval(timer); await app.close(); await db.end(); process.exit(0); });

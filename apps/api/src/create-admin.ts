/* Creates or promotes a Super Admin. Reads ADMIN_EMAIL and ADMIN_PASSWORD so nothing secret lands in the repository. */
import { loadConfig } from './config.ts';
import { connect } from './db.ts';
import { migrate } from './migrate.ts';
import { putSuperAdmin } from './super-admin.ts';
const config = loadConfig(); const db = connect(config.databaseUrl, config.databaseSsl);
await migrate(db); await putSuperAdmin(db, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'command line');
console.log('Super Admin is ready.'); await db.end();

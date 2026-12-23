import { readdir, readFile } from 'node:fs/promises';
import { connect, tx, type Db } from './db.ts';
const dir = new URL('../migrations/', import.meta.url);
/** Applies pending SQL files in order. An advisory lock makes concurrent starts safe. */
export async function migrate(db: Db) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort(); const applied: string[] = [];
  await tx(db, async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(727274)'); await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await c.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    for (const f of files) if (!done.has(f)) { await c.query(await readFile(new URL(f, dir), 'utf8')); await c.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]); applied.push(f); }
  });
  return applied;
}
if (import.meta.main ?? process.argv[1]?.endsWith('migrate.ts')) { const { loadConfig } = await import('./config.ts'); const c = loadConfig(); const db = connect(c.databaseUrl, c.databaseSsl); console.log('Applied:', (await migrate(db)).join(', ') || 'nothing to do'); await db.end(); }

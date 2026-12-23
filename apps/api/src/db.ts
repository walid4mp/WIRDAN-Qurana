import pg from 'pg';
export type Db = pg.Pool;
export type Q = Pick<pg.PoolClient, 'query'>;
export const connect = (url: string, ssl = false): Db => new pg.Pool({ connectionString: url, max: 10, ssl: ssl ? { rejectUnauthorized: true } : undefined });
export async function tx<T>(db: Db, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

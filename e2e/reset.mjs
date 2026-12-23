/* Empties the end-to-end database. Refuses any database that is not clearly a test one. */
import pg from 'pg'; const u = process.env.DATABASE_URL; if (!/test/.test(new URL(u).pathname)) throw new Error('Not a test database'); const c = new pg.Client(u); await c.connect(); await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public'); await c.end();

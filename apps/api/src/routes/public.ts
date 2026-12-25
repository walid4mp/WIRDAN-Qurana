import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HttpError, parse, recordError, strict } from '../app.ts';
import { BUNDLED_IDS, liveBank } from '../bank.ts';
import { tx } from '../db.ts';
import { riwayat } from '../riwayat.ts';
import { result } from '../schemas.ts';
import { sha } from '../security.ts';
const SCREENS = new Set(['/', '/quran', '/adhkar', '/prayer', '/more', '/reader', '/khatma', '/hadith', '/downloads', '/prayer-settings', '/timetable', '/ramadan', '/card', '/gallery', '/quiz', '/quiz-play', '/leaderboard', '/challenges', '/progress', '/adhan', '/weather', '/alarms', '/notifications', '/settings', '/qibla', '/account', '/articles', '/article', '/inbox', '/legal', '/location', '/onboarding']);
const DAILY_CAP = 60;
export default async function (app: FastifyInstance) {
  const { db, auth } = app.ctx;
  app.get('/content', async (req, rep) => {
    const rows = (await db.query(`SELECT kind, id, data, published, published_at FROM content ORDER BY coalesce(published_at, created_at) DESC, id`)).rows; const of = (k: string) => rows.filter((r) => r.kind === k); const live = (k: string) => of(k).filter((r) => r.published); const item = (r: any) => ({ id: r.id, ...r.data });
    const rw = await riwayat(db); const reciter = (warsh: boolean) => of('reciter').filter((r) => (r.data.riwaya === 'warsh') === warsh).map((r) => ({ ...item(r), enabled: r.published }));
    const body = {
      ads: (await db.query(`SELECT value FROM settings WHERE key = 'ads'`)).rows[0].value,
      articles: live('article').map((r) => ({ ...item(r), published: r.published_at })), announcements: live('announcement').slice(0, 50).map((r) => ({ ...item(r), at: r.published_at })),
      challenges: live('challenge').map(item), cards: live('card').map(item), categories: live('category').map(item).reverse(),
      reciters: reciter(false), /* Apart, because app versions from before riwayat would list them among the Hafs reciters. */ warshReciters: reciter(true),
      riwayat: { countries: rw.countries, approved: rw.approvals.warsh ? { warsh: rw.approvals.warsh.sha } : {} }, questions: live('question').map(item), removedQuestions: of('question').filter((r) => !r.published && BUNDLED_IDS.has(r.id)).map((r) => r.id),
      translations: Object.fromEntries(live('translation').map((r) => [r.id, r.data])),
    };
    const tag = `"${sha(JSON.stringify(body)).slice(0, 32)}"`; rep.header('etag', tag).header('cache-control', 'public, max-age=60'); return req.headers['if-none-match'] === tag ? rep.code(304).send() : body;
  });
  app.get<{ Params: { id: string } }>('/media/:id', async (req, rep) => { const m = (await db.query('SELECT mime, bytes FROM media WHERE id = $1', [parse(z.uuid(), req.params.id)])).rows[0]; if (!m) throw new HttpError(404, 'not_found'); return rep.type(m.mime).header('cache-control', 'public, max-age=31536000, immutable').send(m.bytes); });
  app.post('/quiz/results', { onRequest: auth() }, async (req) => {
    const b = parse(result, req.body); const bank = await liveBank(db); const seen = new Set<string>(); let correct = 0; const won: { id: string; points: number }[] = [];
    for (const a of b.answers) { const q = bank.get(a.id); if (!q || seen.has(a.id)) continue; seen.add(a.id); if (q.type === 'tf' ? a.choice >= 0 && (a.choice === 1) === q.answer : a.choice === 0) { correct++; won.push({ id: q.id, points: q.level * 2 }); } }
    return tx(db, async (c) => {
      const isNew = (await c.query('INSERT INTO quiz_results (user_id, id, mode, correct, total) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [req.me.id, b.id, b.mode, correct, seen.size])).rowCount; if (!isNew || !won.length) return { points: 0, correct };
      await c.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [req.me.id]); const used = +(await c.query(`SELECT count(*) FROM quiz_points WHERE user_id = $1 AND day = (now() AT TIME ZONE 'utc')::date`, [req.me.id])).rows[0].count; const take = won.slice(0, Math.max(0, DAILY_CAP - used));
      const r = await c.query('INSERT INTO quiz_points (user_id, question_id, points) SELECT $1, * FROM unnest($2::text[], $3::int[]) ON CONFLICT DO NOTHING RETURNING points', [req.me.id, take.map((w) => w.id), take.map((w) => w.points)]); return { points: r.rows.reduce((s, x) => s + x.points, 0), correct };
    });
  });
  app.get('/leaderboard', { onRequest: auth() }, async (req) => {
    const { period } = parse(z.object({ period: z.enum(['week', 'month', 'all']).default('week') }), req.query);
    const r = await db.query(`WITH s AS (SELECT u.id, u.name, u.show_on_board, sum(p.points)::int points FROM quiz_points p JOIN users u ON u.id = p.user_id WHERE NOT u.disabled AND ($1 = 'all' OR p.day >= date_trunc(CASE WHEN $1 = 'all' THEN 'week' ELSE $1 END, now() AT TIME ZONE 'utc')::date) GROUP BY u.id), r AS (SELECT *, rank() OVER (ORDER BY points DESC)::int rank FROM s WHERE show_on_board OR id = $2) SELECT rank, name, points, id = $2 AS me FROM r WHERE rank <= 100 OR id = $2 ORDER BY rank, name LIMIT 101`, [period, req.me.id]); return { rows: r.rows };
  });
  app.post('/events', strict(20), async (req, rep) => {
    const { screens } = parse(z.object({ screens: z.record(z.string().max(80), z.int().min(1).max(1000)) }), req.body); const m = new Map<string, number>();
    for (const [k, v] of Object.entries(screens)) { const s = `/${k.split('/')[1] ?? ''}`; if (SCREENS.has(s)) m.set(s, (m.get(s) ?? 0) + v); }
    if (m.size) await db.query(`INSERT INTO usage_daily (day, screen, count) SELECT (now() AT TIME ZONE 'utc')::date, * FROM unnest($1::text[], $2::bigint[]) ON CONFLICT (day, screen) DO UPDATE SET count = usage_daily.count + excluded.count`, [[...m.keys()], [...m.values()]]); return rep.code(204).send();
  });
  app.post('/errors', strict(20), async (req, rep) => { const b = parse(z.object({ message: z.string().max(500), stack: z.string().max(4000), screen: z.string().max(80).optional() }), req.body); await recordError(db, { source: 'app', ...b }); return rep.code(204).send(); });
}

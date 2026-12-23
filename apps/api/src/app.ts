import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import { existsSync } from 'node:fs';
import { ZodError, type ZodType } from 'zod';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { tidyDeletions } from './deletion.ts';
import { createMailer, type Mailer } from './mail.ts';
import accountRoutes from './routes/account.ts';
import adminRoutes from './routes/admin.ts';
import pageRoutes from './routes/pages.ts';
import publicRoutes from './routes/public.ts';
import { Tokens } from './security.ts';

export type Role = 'user' | 'admin' | 'super_admin';
export interface Me { id: string; email: string; name: string; role: Role; show_on_board: boolean; password_hash: string; token_version: number }
export class HttpError extends Error { status: number; code: string; constructor(status: number, code: string) { super(code); this.status = status; this.code = code; } }
export const parse = <T>(s: ZodType<T>, v: unknown): T => s.parse(v);
export interface Ctx { db: Db; config: Config; tokens: Tokens; mail: Mailer | null; auth(min?: Role): (req: FastifyRequest, rep: FastifyReply) => Promise<void> }
declare module 'fastify' { interface FastifyRequest { me: Me } interface FastifyInstance { ctx: Ctx } }
const RANK: Record<Role, number> = { user: 0, admin: 1, super_admin: 2 };
/** Strict limit for anything that checks a password or a code. */
export const strict = (max = 10) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } });

export async function buildApp(config: Config, db: Db, opts: { mail?: Mailer | null; logger?: boolean; rateLimit?: boolean } = {}) {
  const app = Fastify({ trustProxy: typeof config.trustProxy === 'number' ? (_a: string, hop: number) => hop < (config.trustProxy as number) : config.trustProxy, bodyLimit: 64 * 1024, logger: opts.logger ? { redact: ['req.headers.authorization', 'req.headers.cookie'] } : false, routerOptions: { maxParamLength: 1300 } });
  const tokens = new Tokens(config.jwtSecret);
  app.decorate('ctx', {
    db, config, tokens, mail: opts.mail !== undefined ? opts.mail : createMailer(config),
    // Role and status come from the database on every request, so revoking access is immediate.
    auth: (min: Role = 'user') => async (req) => {
      const t = await tokens.verify(/^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1] ?? ''); if (!t) throw new HttpError(401, 'unauthorized');
      const u = (await db.query('SELECT id, email, name, role, show_on_board, password_hash, token_version, disabled FROM users WHERE id = $1', [t.id])).rows[0];
      if (!u || u.disabled || u.token_version !== t.version) throw new HttpError(401, 'unauthorized');
      if (RANK[u.role as Role] < RANK[min]) throw new HttpError(403, 'forbidden');
      req.me = u;
    },
  } satisfies Ctx);
  await app.register(helmet, { contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:', 'https:'], connectSrc: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"], upgradeInsecureRequests: config.production ? [] : null } }, crossOriginResourcePolicy: { policy: 'cross-origin' } });
  await app.register(cors, { origin: config.origins.length ? config.origins : false, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] });
  await app.register(cookie);
  await app.register(rateLimit, { max: opts.rateLimit === false ? 1e9 : 300, timeWindow: '1 minute', errorResponseBuilder: () => new HttpError(429, 'rate_limited') });
  app.setErrorHandler((e: Error & { statusCode?: number; code?: string }, req, rep) => {
    if (e instanceof ZodError) return rep.code(400).send({ error: 'invalid_input', issues: e.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
    if (e instanceof HttpError) return rep.code(e.status).send({ error: e.code });
    if (e.statusCode && e.statusCode < 500) return rep.code(e.statusCode).send({ error: e.statusCode === 413 ? 'too_large' : 'invalid_input' });
    req.log.error(e); recordError(db, { source: 'api', message: e.message, stack: e.stack ?? '', screen: `${req.method} ${req.routeOptions.url ?? ''}` }).catch(() => {});
    return rep.code(500).send({ error: 'server_error' });
  });
  app.setNotFoundHandler((_req, rep) => rep.code(404).send({ error: 'not_found' }));
  app.get('/health', async () => { await db.query('SELECT 1'); return { ok: true }; });
  await app.register(accountRoutes, { prefix: '/v1' }); await app.register(publicRoutes, { prefix: '/v1' }); await app.register(adminRoutes, { prefix: '/v1/admin' }); await app.register(pageRoutes);
  if (config.adminDir && existsSync(config.adminDir)) { await app.register(fastifyStatic, { root: config.adminDir, prefix: '/admin/' }); app.get('/admin', (_q, rep) => rep.redirect('/admin/')); }
  return app;
}
import { sha } from './security.ts';
export async function recordError(db: Db, e: { source: string; message: string; stack: string; screen?: string }) {
  const fp = sha([e.source, e.message.replace(/\d+/g, '#'), e.stack.split('\n')[1]?.replace(/\d+/g, '#') ?? ''].join('|'));
  await db.query(`INSERT INTO app_errors (fingerprint, source, message, stack, screen) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (fingerprint) DO UPDATE SET count = app_errors.count + 1, last_seen = now(), resolved = false, screen = excluded.screen`, [fp, e.source, e.message, e.stack, e.screen ?? null]);
}
/** Retention promised in the privacy policy. */
export async function cleanup(db: Db, mail: Mailer | null = null) { await tidyDeletions(db, mail); await db.query(`DELETE FROM app_errors WHERE last_seen < now() - interval '90 days'`); await db.query('DELETE FROM sessions WHERE expires_at < now()'); await db.query('DELETE FROM reset_codes WHERE expires_at < now()'); }

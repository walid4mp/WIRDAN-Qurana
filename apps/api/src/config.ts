import { resolve } from 'node:path';
const env = process.env;
const need = (k: string) => { const v = env[k]; if (!v) throw new Error(`Missing environment variable ${k}. See ENV.example.`); return v; };
export interface Config { databaseUrl: string; jwtSecret: string; port: number; host: string; origins: string[]; trustProxy: boolean | number; production: boolean; smtpUrl?: string; brevoKey?: string; mailFrom?: string; adminDir?: string; publicUrl?: string; databaseSsl: boolean }
export function loadConfig(): Config {
  const jwtSecret = need('JWT_SECRET'); if (jwtSecret.length < 32) throw new Error('JWT_SECRET must have at least 32 characters.');
  return { databaseUrl: need('DATABASE_URL'), jwtSecret, port: Number(env.PORT ?? 8080), host: env.HOST ?? '0.0.0.0', origins: (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean), trustProxy: /^\d+$/.test(env.TRUST_PROXY ?? '') ? Number(env.TRUST_PROXY) : env.TRUST_PROXY === 'true', production: env.NODE_ENV === 'production', smtpUrl: env.SMTP_URL || undefined, brevoKey: env.BREVO_API_KEY || undefined, mailFrom: env.MAIL_FROM || undefined, adminDir: env.ADMIN_DIR ? resolve(env.ADMIN_DIR) : undefined, publicUrl: env.PUBLIC_URL?.replace(/\/$/, '') || undefined, databaseSsl: env.DATABASE_SSL === 'true' };
}

import { readFileSync } from 'node:fs';
import type { Q } from './db.ts';
const data = new URL('../../mobile/src/data/', import.meta.url);
export const bundled = (f: string) => JSON.parse(readFileSync(new URL(f, data), 'utf8'));
export interface Question { id: string; cat: string; level: number; type: 'mc' | 'tf'; answer?: boolean; [k: string]: unknown }
export const QUESTIONS: Question[] = bundled('quiz.json');
export const BUNDLED_IDS = new Set(QUESTIONS.map((q) => q.id));
/** Bundled questions with the editors' changes applied: published rows replace or add, unpublished rows hide. */
export async function liveBank(db: Q) { const m = new Map(QUESTIONS.map((q) => [q.id, q])); for (const r of (await db.query(`SELECT id, data, published FROM content WHERE kind = 'question'`)).rows) if (r.published) m.set(r.id, { id: r.id, ...r.data }); else m.delete(r.id); return m; }

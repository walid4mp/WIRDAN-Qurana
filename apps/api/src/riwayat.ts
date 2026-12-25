import { bundled } from './bank.ts';
import type { Q } from './db.ts';
type Id = 'hafs' | 'warsh';
export interface Approval { sha: string; reviewer: string; credential: string; note: string; at: string; by: string }
export interface RiwayaState { countries: string[]; approvals: { warsh?: Approval } }
export const TEXTS: Record<Id, { file: string; approved: boolean; countries?: string[] }> = bundled('riwayat.json');
export const DEFAULT_COUNTRIES = TEXTS.warsh.countries!;
/** Fingerprint of the text in this release. An approval names the text it was given for and never carries over to another. */
export const textSha = (id: Id): string => bundled('checksums.json')[TEXTS[id].file];
export async function riwayat(db: Q): Promise<RiwayaState> { const v = (await db.query(`SELECT value FROM settings WHERE key = 'riwayat'`)).rows[0]?.value; return { countries: DEFAULT_COUNTRIES, approvals: {}, ...v }; }
export const saveRiwayat = (db: Q, s: RiwayaState) => db.query(`INSERT INTO settings (key, value) VALUES ('riwayat', $1) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now()`, [JSON.stringify(s)]);

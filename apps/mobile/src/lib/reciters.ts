import { mushafOf } from './mushaf';
import { AUDIO_BASE, type Reciter } from './reciter-list';

export { AUDIO_BASE, RECITERS, type Reciter } from './reciter-list';
/** The Abdul Basit files follow the Warsh count except in two surahs, found by comparing every file's length with its verse and confirmed by listening. */
const ODD: Partial<Record<string, Partial<Record<number, 'hafs' | { twice: number }>>>> = { 'warsh/warsh_Abdul_Basit_128kbps': { 26: { twice: 210 }, 67: 'hafs' } };

/** One audio file and the verses (indexes in the reciter's own mushaf) that it recites. */
export interface Clip { s: number; a: number; v: number[] }
export function clipsOf(r: Reciter, s: number): Clip[] {
  const m = mushafOf(r.riwaya); const x = m.surahs[s - 1]; const odd = ODD[r.id]?.[s]; const n = (len: number, f: (a: number) => number[]) => Array.from({ length: len }, (_, k) => ({ s, a: k + 1, v: f(k + 1) }));
  if (typeof odd === 'object') return n(x.count + 1, (a) => [x.start + (a > odd.twice ? a - 2 : a - 1)]);
  if (r.riwaya === 'hafs' || (odd ?? r.numbering ?? 'warsh') === 'warsh') return n(x.count, (a) => [x.start + a - 1]);
  const h = mushafOf('hafs'); return n(h.surahs[s - 1].count, (a) => m.fromHafs(h.indexOf(s, a)));
}
/** The files to play, in order, for the wanted verses. A file shared by two verses plays once. */
export function clipsFor(r: Reciter, verses: number[]): Clip[] {
  const m = mushafOf(r.riwaya); const cache = new Map<number, Map<number, Clip[]>>(); const out: Clip[] = [];
  for (const i of verses) {
    const s = m.surahOf(i).n; let map = cache.get(s);
    if (!map) { map = new Map(); for (const c of clipsOf(r, s)) for (const v of c.v) map.set(v, [...(map.get(v) ?? []), c]); cache.set(s, map); }
    for (const c of map.get(i) ?? []) if (out.at(-1) !== c) out.push(c);
  }
  return out;
}
const p3 = (n: number) => String(n).padStart(3, '0');
export const ayahFile = (s: number, a: number) => `${p3(s)}${p3(a)}.mp3`;
export const ayahUrl = (r: Reciter, s: number, a: number) => `${(r.base ?? AUDIO_BASE).replace(/\/$/, '')}/${r.id}/${ayahFile(s, a)}`;

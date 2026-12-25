import wmeta from '../data/warsh-meta.json';
import type { Lang } from './i18n';
import { AYAH_COUNT, ayat, BASMALA, JUZ_STARTS, normalize, PAGE_STARTS, QUARTER_STARTS, SAJDA, search, SURAHS, translation, type SearchResult, type Surah } from './quran';
import type { Riwaya } from './riwaya';

/**
 * One complete mushaf: its own text, numbering, pages and divisions. An index is only meaningful inside its mushaf.
 * What is stored (bookmarks, last place, cards) uses the Hafs index as a common key, converted by `fromHafs` and `toHafs`.
 */
export interface Mushaf {
  id: Riwaya; count: number; surahs: Surah[]; juz: number[]; quarters: number[]; sajda: Set<number>; font: 'AmiriQuran' | 'Warsh';
  ayat: () => string[]; basmala: () => string;
  surahOf: (i: number) => Surah; ref: (i: number) => { s: number; a: number }; indexOf: (s: number, a: number) => number;
  pageOf: (i: number) => number; juzOf: (i: number) => number; hizbOf: (i: number) => number; pageRange: (p: number) => [number, number];
  label: (i: number, lang: Lang) => string;
  /** Verses here that hold this Hafs verse: several when it is divided. */
  fromHafs: (h: number) => number[];
  /** Hafs verses held by this verse: several when they are joined. */
  toHafs: (i: number) => number[];
}
const last = (starts: number[], i: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= i) lo = m; else hi = m - 1; } return lo; };
type Parts = Pick<Mushaf, 'id' | 'count' | 'surahs' | 'juz' | 'quarters' | 'sajda' | 'font' | 'ayat' | 'basmala' | 'fromHafs' | 'toHafs'> & { pages: number[] };
function make({ pages, ...m }: Parts): Mushaf {
  const starts = m.surahs.map((s) => s.start); const surahOf = (i: number) => m.surahs[last(starts, i)]; const ref = (i: number) => { const s = surahOf(i); return { s: s.n, a: i - s.start + 1 }; };
  return {
    ...m, surahOf, ref, indexOf: (s, a) => m.surahs[s - 1].start + a - 1,
    pageOf: (i) => last(pages, i) + 1, juzOf: (i) => last(m.juz, i) + 1, hizbOf: (i) => Math.floor(last(m.quarters, i) / 4) + 1,
    pageRange: (p) => [pages[p - 1], (pages[p] ?? m.count) - 1],
    label: (i, lang) => { const r = ref(i), s = surahOf(i); return lang === 'ar' ? `${s.ar}: ${r.a}` : `${s.tr} ${r.s}:${r.a}`; },
  };
}
let _w: string[], _ws: string[];
const text = () => (_w ??= require('../data/warsh.json') as string[]);
const table = wmeta.fromHafs as [number, number][];
const back: number[][] = Array.from({ length: 6214 }, () => []);
table.forEach(([a, n], h) => { for (let k = a; k < a + n; k++) back[k].push(h); });
back[0] = [1]; // The basmala opens al-Fatihah but is not a numbered verse in this count.
const hafs = () => make({ id: 'hafs', count: AYAH_COUNT, surahs: SURAHS, pages: PAGE_STARTS, juz: JUZ_STARTS, quarters: QUARTER_STARTS, sajda: SAJDA, font: 'AmiriQuran', ayat, basmala: BASMALA, fromHafs: (h) => [h], toHafs: (i) => [i] });
const warsh = () => make({
  id: 'warsh', count: back.length, surahs: SURAHS.map((s, i) => ({ ...s, count: wmeta.surahs[i][0], start: wmeta.surahs[i][1], page: wmeta.surahs[i][2] })),
  pages: wmeta.pages, juz: wmeta.juz, quarters: wmeta.quarters, sajda: new Set(wmeta.sajda), font: 'Warsh', ayat: text, basmala: () => wmeta.basmala,
  fromHafs: (h) => { const [a, n] = table[h]; return Array.from({ length: n }, (_, k) => a + k); }, toHafs: (i) => back[i],
});
// Built on first use: this file and the store import each other's helpers, so nothing here may run while they load.
const made: Partial<Record<Riwaya, Mushaf>> = {};
export const mushafOf = (r: Riwaya): Mushaf => (made[r] ??= r === 'warsh' ? warsh() : hafs());
/** In Hafs the basmala of al-Fatihah is verse 1; in Warsh it is an unnumbered line like in other surahs. At-Tawbah has none. */
export const showsBasmala = (m: Mushaf, n: number) => n !== 9 && (n !== 1 || m.id === 'warsh');

/** A stored verse as the chosen mushaf writes and numbers it. A divided verse is quoted whole, with both numbers. */
export function quote(m: Mushaf, h: number, lang: Lang) {
  const v = m.fromHafs(h); const a = m.ref(v[0]).a;
  return { first: v[0], text: v.map((i) => m.ayat()[i]).join(' '), label: v.length > 1 ? `${m.label(v[0], lang)}-${a + v.length - 1}` : m.label(v[0], lang) };
}
/** Translations and tafsir follow the Hafs count; this gives everything said about one verse here. */
export const meaning = (m: Mushaf, i: number, tr: 'fr' | 'en') => m.toHafs(i).map((h) => translation(tr)[h]).join(' ');

export function searchIn(m: Mushaf, q: string, lang: 'fr' | 'en', limit = 100): SearchResult {
  if (m.id === 'hafs') return search(q, lang, limit);
  const r = /^\s*(\d{1,3})\s*[:\-/]\s*(\d{1,3})\s*$/.exec(q);
  if (r) { const s = m.surahs[+r[1] - 1]; return { surahs: s ? [s] : [], ayat: s && +r[2] >= 1 && +r[2] <= s.count ? [m.indexOf(+r[1], +r[2])] : [] }; }
  const base = search(q, lang, AYAH_COUNT); const hits = new Set(base.ayat.flatMap(m.fromHafs)); const n = normalize(q);
  // Everyday spelling is matched through the common index; the Warsh spelling itself is matched here.
  if (n.length >= 2 && /[\u0600-\u06ff]/.test(q)) (_ws ??= require('../data/warsh-search.json') as string[]).forEach((t, i) => { if (t.includes(n)) hits.add(i); });
  return { surahs: base.surahs.map((s) => m.surahs[s.n - 1]), ayat: [...hits].sort((a, b) => a - b).slice(0, limit) };
}

/** Whole pages of `to` that are already covered by the first `read` pages of `from`. Never counts an unread line as read. */
export function convertPages(read: number, from: Riwaya, to: Riwaya): number {
  if (from === to || read <= 0) return Math.max(0, read); if (read >= 604) return 604;
  const A = mushafOf(from), B = mushafOf(to); const end = A.pageRange(read)[1];
  // A verse of B is covered when every Hafs verse it holds is; a divided verse counts only once its last part is read.
  const covered = (i: number) => (to === 'hafs' ? A.fromHafs(i).every((k) => k <= end) : B.toHafs(i).every((h) => h <= end));
  let p = Math.min(604, read + 3); while (p > 0 && !covered(B.pageRange(p)[1])) p--; return p;
}

/** Text to copy or share: verses of one mushaf with their own numbers. Warsh is named, because readers assume Hafs. */
export function shareVerses(m: Mushaf, v: number[], lang: Lang, tr: 'fr' | 'en') {
  const name = (l: Lang) => { const a = m.ref(v[0]).a; return `${m.label(v[0], l)}${v.length > 1 ? `-${a + v.length - 1}` : ''}`; }; const by = m.id === 'warsh' ? ['، برواية ورش عن نافع', ', lecture Warsh ‘an Nafi‘', ', Warsh ‘an Nafi‘'] : ['', '', ''];
  const t = `﴿${v.map((i) => m.ayat()[i]).join(' ')}﴾\n[${name('ar')}${by[0]}]`; if (lang === 'ar') return t;
  const hafs = [...new Set(v.flatMap(m.toHafs))]; return `${t}\n\n${hafs.map((h) => translation(tr)[h]).join(' ')}\n(${lang === 'fr' ? 'Coran' : 'Quran'} ${name(lang)}${by[lang === 'fr' ? 1 : 2]})`;
}

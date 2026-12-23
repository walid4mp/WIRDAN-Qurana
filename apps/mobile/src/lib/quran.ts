import meta from '../data/quran-meta.json';
import { translate, type Lang } from './i18n';

export interface Surah { n: number; ar: string; tr: string; en: string; fr: string; type: string; count: number; start: number; page: number }
export const SURAHS = meta.surahs as Surah[];
export const PAGE_STARTS = meta.pages, JUZ_STARTS = meta.juz, QUARTER_STARTS = meta.quarters, SAJDA = new Set(meta.sajda);
export const AYAH_COUNT = 6236;
/* Large texts are only evaluated when first needed. */
let _a: string[], _s: string[], _t: string[]; const _tr: Partial<Record<'fr' | 'en', string[]>> = {};
export const ayat = () => (_a ??= require('../data/quran.json') as string[]);
export const searchText = () => (_s ??= require('../data/quran-search.json') as string[]);
export const tafsir = () => (_t ??= require('../data/tafsir.json') as string[]);
export const translation = (l: 'fr' | 'en') => (_tr[l] ??= (l === 'fr' ? require('../data/quran-fr.json') : require('../data/quran-en.json')) as string[]);

function lastStart(starts: number[], i: number) { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= i) lo = m; else hi = m - 1; } return lo; }
const SURAH_STARTS = SURAHS.map((s) => s.start);
export const surahOf = (i: number) => SURAHS[lastStart(SURAH_STARTS, i)];
export const pageOf = (i: number) => lastStart(PAGE_STARTS, i) + 1;
export const juzOf = (i: number) => lastStart(JUZ_STARTS, i) + 1;
export const quarterOf = (i: number) => lastStart(QUARTER_STARTS, i);
export const hizbOf = (i: number) => Math.floor(quarterOf(i) / 4) + 1;
export const ref = (i: number) => { const s = surahOf(i); return { s: s.n, a: i - s.start + 1 }; };
export const indexOf = (s: number, a: number) => SURAHS[s - 1].start + a - 1;
export const pageRange = (p: number): [number, number] => [PAGE_STARTS[p - 1], (PAGE_STARTS[p] ?? AYAH_COUNT) - 1];
export const surahName = (s: Surah, lang: Lang) => (lang === 'ar' ? s.ar : s.tr);
export const refLabel = (i: number, lang: Lang) => { const r = ref(i); return lang === 'ar' ? `${surahOf(i).ar}: ${r.a}` : `${surahOf(i).tr} ${r.s}:${r.a}`; };
export const BASMALA = () => ayat()[0];
export const hasBasmala = (n: number) => n !== 1 && n !== 9;

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08f0-\u08f2\u0640]/g;
export const normalize = (t: string) => t.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
export interface SearchResult { surahs: Surah[]; ayat: number[] }
export function search(q: string, lang: 'fr' | 'en', limit = 100): SearchResult {
  const r = /^\s*(\d{1,3})\s*[:\-/]\s*(\d{1,3})\s*$/.exec(q);
  if (r) { const s = SURAHS[+r[1] - 1]; return { surahs: s ? [s] : [], ayat: s && +r[2] >= 1 && +r[2] <= s.count ? [indexOf(+r[1], +r[2])] : [] }; }
  const n = normalize(q); if (!n) return { surahs: [], ayat: [] };
  const strip = (x: string) => normalize(x).replace(/^ال/, '');
  const surahs = SURAHS.filter((s) => String(s.n) === n || strip(s.ar).includes(strip(q)) || normalize(s.tr).replace(/ /g, '').includes(n.replace(/ /g, '')));
  const hits: number[] = [];
  if (n.length >= 2 && !/^\d+$/.test(n)) {
    const src = /[\u0600-\u06ff]/.test(q) ? searchText() : null; const tr = src ? null : translation(lang);
    for (let i = 0; i < AYAH_COUNT && hits.length < limit; i++) if (src ? src[i].includes(n) : normalize(tr![i]).includes(n)) hits.push(i);
  }
  return { surahs, ayat: hits };
}
export function shareText(i: number, lang: Lang, tr: 'fr' | 'en') {
  const t = `﴿${ayat()[i]}﴾\n[${refLabel(i, 'ar')}]`;
  return lang === 'ar' ? t : `${t}\n\n${translation(tr)[i]}\n(${translate(lang, '', 'Coran', 'Quran')} ${refLabel(i, lang)})`;
}
/** Deterministic daily pick from short, self-contained verses. */
const DAILY: [number, number][] = [[2, 152], [2, 153], [2, 186], [2, 201], [2, 286], [3, 8], [3, 103], [3, 139], [3, 160], [3, 200], [4, 110], [5, 2], [6, 162], [7, 156], [8, 2], [9, 51], [10, 62], [11, 88], [12, 87], [13, 28], [14, 7], [15, 99], [16, 97], [16, 128], [17, 9], [17, 80], [18, 46], [20, 114], [21, 87], [23, 1], [24, 35], [25, 63], [25, 74], [28, 77], [29, 69], [30, 21], [31, 17], [33, 41], [33, 56], [35, 34], [39, 53], [40, 60], [41, 34], [42, 19], [47, 7], [49, 13], [50, 16], [51, 56], [55, 60], [57, 4], [59, 18], [62, 10], [64, 11], [65, 3], [73, 20], [87, 14], [93, 5], [94, 6], [99, 7], [103, 3]];
export const DAILY_AYAT = DAILY.map(([s, a]) => indexOf(s, a));
export const dayNumber = (key: string) => Math.floor(Date.parse(`${key}T00:00:00Z`) / 864e5);
export const dailyAyah = (key: string) => DAILY_AYAT[dayNumber(key) % DAILY_AYAT.length];

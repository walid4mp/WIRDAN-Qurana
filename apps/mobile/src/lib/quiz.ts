import raw from '../data/quiz.json';
import { AYAH_COUNT, ayat, dayNumber, ref, SURAHS, surahOf } from './quran';

export interface Question { id: string; cat: string; level: 1 | 2 | 3; type: 'mc' | 'tf'; q: string[]; options?: string[][]; answer?: boolean; exp: string[]; src: string[] }
export const QUIZ_CATS = [
  ['quran', 'book-open-page-variant', 'القرآن الكريم', 'Le Coran', 'The Quran'], ['prophets', 'account-star', 'الأنبياء والرسل', 'Prophètes', 'Prophets'],
  ['seerah', 'map-marker-path', 'السيرة النبوية', 'Sira', 'Seerah'], ['sahaba', 'account-group', 'الصحابة', 'Compagnons', 'Companions'],
  ['fiqh', 'scale-balance', 'الفقه والعبادات', 'Fiqh et adorations', 'Fiqh & worship'], ['aqeedah', 'shield-star', 'العقيدة', 'Croyance', 'Creed'],
  ['hadith', 'format-quote-close', 'الحديث الشريف', 'Hadith', 'Hadith'], ['history', 'castle', 'التاريخ الإسلامي', 'Histoire', 'Islamic history'],
  ['ramadan', 'moon-waning-crescent', 'رمضان والصيام', 'Ramadan et jeûne', 'Ramadan & fasting'], ['general', 'lightbulb-on', 'معلومات عامة', 'Culture générale', 'General'],
] as const;
let bank: Question[] = raw as unknown as Question[];
export const questions = () => bank;
/** Server-managed questions replace bundled ones with the same id. */
export function mergeQuestions(remote: Question[], removed: string[] = []) {
  const m = new Map((raw as unknown as Question[]).map((q) => [q.id, q]));
  remote.forEach((q) => m.set(q.id, q)); removed.forEach((i) => m.delete(i)); bank = [...m.values()];
}
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffle<T>(a: readonly T[], r: () => number) { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

/** Questions computed from the bundled mushaf itself, so their answers are correct by construction. */
export function generated(n: number, r: () => number): Question[] {
  const out: Question[] = []; const text = ayat(); let guard = 0;
  while (out.length < n && guard++ < n * 50) {
    const kind = Math.floor(r() * 3);
    if (kind === 0) {
      const s = SURAHS[Math.floor(r() * 114)]; const set = new Set([s.count]);
      while (set.size < 4) set.add(Math.max(3, s.count + Math.round((r() - 0.5) * Math.max(12, s.count * 0.6))));
      out.push({ id: `gen-count-${s.n}`, cat: 'quran', level: 3, type: 'mc', q: [`كم عدد آيات سورة ${s.ar}؟`, `Combien de versets compte la sourate ${s.tr} ?`, `How many verses are in Surah ${s.tr}?`], options: [...set].map((c) => [`${c}`, `${c}`, `${c}`]), exp: [`عدد آياتها ${s.count}.`, `Elle compte ${s.count} versets.`, `It has ${s.count} verses.`], src: ['المصحف الشريف (العدّ الكوفي)', 'Le Mushaf (décompte de Koufa)', 'The Mushaf (Kufan count)'] });
    } else if (kind === 1) {
      const s = SURAHS[1 + Math.floor(r() * 112)]; const prev = SURAHS[s.n - 2]; const set = new Set([s.n]); while (set.size < 4) { const x = 1 + Math.floor(r() * 114); if (x !== prev.n) set.add(x); }
      out.push({ id: `gen-next-${s.n}`, cat: 'quran', level: 2, type: 'mc', q: [`ما السورة التي تلي سورة ${prev.ar} في ترتيب المصحف؟`, `Quelle sourate suit ${prev.tr} dans le Mushaf ?`, `Which surah follows ${prev.tr} in the Mushaf?`], options: [...set].map((i) => [SURAHS[i - 1].ar, SURAHS[i - 1].tr, SURAHS[i - 1].tr]), exp: [`سورة ${s.ar} هي السورة رقم ${s.n}.`, `${s.tr} est la sourate n° ${s.n}.`, `${s.tr} is surah number ${s.n}.`], src: ['المصحف الشريف', 'Le Mushaf', 'The Mushaf'] });
    } else {
      const i = Math.floor(r() * AYAH_COUNT); const t = text[i]; const c = surahOf(i);
      if (t.length < 60 || t.length > 180 || text.indexOf(t) !== i || text.lastIndexOf(t) !== i) continue;
      const set = new Set([c.n]); while (set.size < 4) set.add(1 + Math.floor(r() * 114));
      const a = ref(i).a;
      out.push({ id: `gen-ayah-${i}`, cat: 'quran', level: 3, type: 'mc', q: [`في أي سورة وردت هذه الآية؟\n﴿${t}﴾`, `Dans quelle sourate se trouve ce verset ?\n﴿${t}﴾`, `In which surah does this verse occur?\n﴿${t}﴾`], options: [...set].map((x) => [SURAHS[x - 1].ar, SURAHS[x - 1].tr, SURAHS[x - 1].tr]), exp: [`سورة ${c.ar}، الآية ${a}.`, `${c.tr}, verset ${a}.`, `${c.tr}, verse ${a}.`], src: [`${c.ar}: ${a}`, `Coran ${c.n}:${a}`, `Quran ${c.n}:${a}`] });
    }
    if (new Set(out.map((q) => q.id)).size !== out.length) out.pop();
  }
  return out;
}
export type Mode = 'daily' | 'weekly' | 'practice' | 'timed' | 'exam';
export function buildQuiz(mode: Mode, opts: { cat?: string; level?: number; key: string; seed?: number }): Question[] {
  const day = dayNumber(opts.key);
  const seed = mode === 'daily' ? day : mode === 'weekly' ? 1e6 + Math.floor((day + 4) / 7) : opts.seed ?? Date.now();
  const r = rng(seed); const pool = bank.filter((q) => (!opts.cat || q.cat === opts.cat) && (!opts.level || q.level === opts.level));
  const size = { daily: 5, weekly: 12, practice: 10, timed: 15, exam: 20 }[mode];
  // Exams cover the whole category from easy to hard.
  if (mode === 'exam') { const all = shuffle(pool, r).slice(0, size); if (opts.cat === 'quran') all.push(...generated(size - all.length, r)); return all.sort((a, b) => a.level - b.level); }
  const picked = shuffle(pool, r).slice(0, size);
  if ((!opts.cat || opts.cat === 'quran') && picked.length < size) picked.push(...generated(size - picked.length, r));
  return picked;
}
/** Index of the option shown first is always random; option 0 in the data is the correct one. */
export const optionOrder = (q: Question, r: () => number) => shuffle((q.options ?? []).map((_, i) => i), r);
export const isCorrect = (q: Question, choice: number) => (q.type === 'tf' ? (choice === 1) === q.answer : choice === 0);
export const PASS = 0.7;

import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ADHKAR, byCategory, CATEGORIES, dhikrMeaning, dhikrText, HADITH } from '../lib/adhkar';
import { ayat, AYAH_COUNT, hizbOf, indexOf, juzOf, pageOf, pageRange, ref, search, SURAHS, tafsir, translation } from '../lib/quran';
import { questions, QUIZ_CATS } from '../lib/quiz';

const dir = join(__dirname, '../data');
test('bundled religious content is byte-identical to the verified build', () => {
  const sums = JSON.parse(readFileSync(join(dir, 'checksums.json'), 'utf8')) as Record<string, string>;
  const own = Object.entries(sums).filter(([f]) => f !== 'legal.json'); expect(own.length).toBeGreaterThanOrEqual(9);
  for (const [f, h] of own) expect([f, createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')]).toEqual([f, h]);
});
test('mushaf structure', () => {
  expect(SURAHS).toHaveLength(114); expect(SURAHS.reduce((a, s) => a + s.count, 0)).toBe(AYAH_COUNT);
  for (const t of [ayat(), tafsir(), translation('fr'), translation('en')]) { expect(t).toHaveLength(AYAH_COUNT); expect(t.every((x) => x.trim().length > 0)).toBe(true); }
  expect([pageOf(indexOf(2, 255)), juzOf(indexOf(2, 255)), hizbOf(indexOf(2, 255))]).toEqual([42, 3, 5]);
  expect([pageOf(indexOf(18, 1)), juzOf(indexOf(78, 1)), pageOf(indexOf(114, 6))]).toEqual([293, 30, 604]);
  let n = 0; for (let p = 1; p <= 604; p++) { const [a, b] = pageRange(p); expect(a).toBe(n); n = b + 1; } expect(n).toBe(AYAH_COUNT);
  expect(ref(6235)).toEqual({ s: 114, a: 6 });
});
test('search works with and without diacritics, by reference and by name', () => {
  expect(search('الحي القيوم', 'fr').ayat).toEqual(expect.arrayContaining([indexOf(2, 255), indexOf(3, 2)]));
  expect(search('2:255', 'fr').ayat).toEqual([indexOf(2, 255)]); expect(search('300:1', 'fr').ayat).toEqual([]); expect(search('2:900', 'fr').ayat).toEqual([]);
  expect(search('الكهف', 'fr').surahs[0].n).toBe(18); expect(search('kahf', 'en').surahs[0].n).toBe(18); expect(search('(((', 'en').ayat).toEqual([]);
});
test('every adhkar category has complete, sourced entries', () => {
  expect(CATEGORIES).toHaveLength(15); expect(new Set(ADHKAR.map((d) => d.id)).size).toBe(ADHKAR.length);
  for (const c of CATEGORIES) expect(byCategory(c[0]).length).toBeGreaterThan(0);
  for (const d of ADHKAR) { expect(dhikrText(d).length).toBeGreaterThan(4); expect(d.src).toBeTruthy(); expect(d.count).toBeGreaterThan(0); expect(['sahih', 'hasan', 'quran']).toContain(d.grade); expect(dhikrMeaning(d, 'en')).toBeTruthy(); }
  for (const h of HADITH) { expect(h.ar.length).toBeGreaterThan(10); expect(h.n).toMatch(/^\d+$/); }
});
test('quiz bank is complete in three languages', () => {
  expect(questions().length).toBeGreaterThanOrEqual(120); expect(new Set(questions().map((q) => q.id)).size).toBe(questions().length);
  for (const [c] of QUIZ_CATS) expect(questions().filter((q) => q.cat === c).length).toBeGreaterThanOrEqual(10);
  for (const q of questions()) { for (const f of [q.q, q.exp, q.src]) { expect(f).toHaveLength(3); expect(f.every(Boolean)).toBe(true); } if (q.type === 'mc') { expect(q.options).toHaveLength(4); for (const l of [0, 1, 2]) expect(new Set(q.options!.map((o) => o[l])).size).toBe(4); } else expect(typeof q.answer).toBe('boolean'); }
  const tf = (t: string) => questions().find((q) => q.type === 'tf' && q.q[2].includes(t))?.answer;
  expect([tf('one third of the Quran'), tf('seal of the prophets'), tf('Al-Fatihah has ten'), tf('conquered by Saladin')]).toEqual([true, true, false, false]); expect(new Set(questions().map((q) => q.level)).size).toBe(3);
});

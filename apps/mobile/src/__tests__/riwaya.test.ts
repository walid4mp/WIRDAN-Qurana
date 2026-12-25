import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import sums from '../data/checksums.json';
import { applyLocation, CITIES, cityLoc, followCountry } from '../lib/cities';
import { convertPages, meaning, mushafOf, quote, searchIn, shareVerses } from '../lib/mushaf';
import { currentReciter, play, recitersNow, usePlayer } from '../lib/player';
import { useRemote } from '../lib/remote';
import { ayahFile, ayahUrl, clipsFor, clipsOf, RECITERS } from '../lib/reciters';
import { activeRiwaya, defaultRiwaya, isAvailable, textSum, type Riwaya } from '../lib/riwaya';
import { alignKhatma, initialData, keepRiwaya, khatmaPlan, pickData, placeAt, placeIndex, samePlace, sanitizeData, upgrade, useStore, type Khatma } from '../lib/store';
import { mergeData } from '../lib/sync';

jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ addListener: jest.fn(), replace: jest.fn(), play: jest.fn(), pause: jest.fn(), setPlaybackRate: jest.fn(), setActiveForLockScreen: jest.fn(), clearLockScreenControls: jest.fn() }), setAudioModeAsync: jest.fn(() => Promise.resolve()) }));

const H = mushafOf('hafs'), W = mushafOf('warsh'); const both = [H, W];
const approve = () => useStore.getState().setSettings({ riwayaApproved: textSum('warsh') });
const city = (country: string) => cityLoc(CITIES.find((c) => c.country === country)!, 'ar');
const store = () => useStore.getState();
beforeEach(() => { useRemote.setState({ reciters: RECITERS }); store().replaceAll({ ...initialData(), onboarded: true }); });

describe('text', () => {
  test('is the verified King Fahd Complex text, whole, with its own count', () => {
    expect(createHash('sha256').update(readFileSync(join(__dirname, '../data/warsh.json'))).digest('hex')).toBe(sums['warsh.json']);
    expect(sums['warsh.json']).toBe('909efd6beaae1a67b78f07d24a8f36c6a98c76723155a9d5c48553f1ab2a13d4');
    expect(sums['quran.json']).toBe('b2e4549cc5c152fdd40fff9b770140b9cd5acc3e766b018e65b39d285952c0de');
    expect(createHash('sha256').update(readFileSync(join(__dirname, '../../assets/fonts/uthmanic_warsh_v21.ttf'))).digest('hex')).toBe('b436fb89e1d26f827cd6a3c4d632fb68a49cc954c4ac90699a9502da25555230');
    expect([W.count, W.ayat().length, H.count, H.ayat().length]).toEqual([6214, 6214, 6236, 6236]); expect(W.ayat().every((t) => t.trim().length > 1)).toBe(true);
    expect([1, 2, 3, 4, 5, 6, 7, 9, 26, 67, 114].map((n) => W.surahs[n - 1].count)).toEqual([7, 285, 200, 175, 122, 167, 206, 130, 226, 31, 6]);
  });
  test('the two mushafs differ where the riwayat are known to differ', () => {
    const w = (s: number, a: number) => W.ayat()[W.indexOf(s, a)], h = (s: number, a: number) => H.ayat()[H.indexOf(s, a)];
    expect(w(1, 3)).toMatch(/^مَلِكِ/); expect(h(1, 4)).toMatch(/^مَٰلِكِ/);
    expect(w(3, 133)).toMatch(/^۞ سَارِعُوٓاْ/); expect(h(3, 133)).toMatch(/وَسَارِعُو/);
    expect(w(91, 15)).toMatch(/^فَلَا/); expect(h(91, 15)).toMatch(/^وَلَا/);
    expect(w(57, 23)).not.toMatch(/هُوَ/); expect(h(57, 24)).toMatch(/هُوَ/);
    expect(w(2, 253).endsWith("\u0642\u064e\u064a\u0651\u064f\u0648\u0645\u064f\u06d6")).toBe(true); expect(w(2, 254)).toMatch(/^لَا تَ/);
  });
  test('verses, pages, juz and quarters are continuous in each mushaf', () => {
    for (const m of both) {
      let n = 0; for (const s of m.surahs) { expect(s.start).toBe(n); n += s.count; expect(m.pageOf(s.start)).toBe(s.page); } expect(n).toBe(m.count);
      n = 0; for (let p = 1; p <= 604; p++) { const [a, b] = m.pageRange(p); expect(a).toBe(n); expect(b).toBeGreaterThanOrEqual(a); n = b + 1; } expect(n).toBe(m.count);
      expect(m.juz).toHaveLength(30); expect(m.quarters).toHaveLength(240); expect(m.juz.every((j, i) => m.quarters[i * 8] === j)).toBe(true);
      for (let i = 0; i < m.count; i++) { const r = m.ref(i); expect(m.indexOf(r.s, r.a)).toBe(i); }
    }
    expect([H.sajda.size, W.sajda.size]).toEqual([15, 14]);
  });
});

describe('conversion', () => {
  test('covers every verse in both directions, in order, inside the same surah', () => {
    let prev = 0;
    for (let h = 0; h < H.count; h++) { const v = W.fromHafs(h); expect(v.length).toBeGreaterThan(0); expect(v[0]).toBeGreaterThanOrEqual(prev); prev = v.at(-1)!; for (const i of v) { expect(W.ref(i).s).toBe(H.ref(h).s); if (h) expect(W.toHafs(i)).toContain(h); } }
    for (let i = 0; i < W.count; i++) { expect(W.toHafs(i).length).toBeGreaterThan(0); for (const h of W.toHafs(i)) expect(W.fromHafs(h)).toContain(i); }
  });
  test('joined and divided verses are quoted whole with the right numbers', () => {
    expect(quote(W, H.indexOf(2, 255), 'ar').label).toBe('البقرة: 253-254'); expect(quote(H, H.indexOf(2, 255), 'ar').label).toBe('البقرة: 255');
    expect(quote(W, H.indexOf(2, 2), 'en').label).toMatch(/2:1$/); expect(meaning(W, W.indexOf(2, 1), 'en').length).toBeGreaterThan(meaning(H, H.indexOf(2, 2), 'en').length);
    expect(meaning(W, 0, 'en')).toBe(meaning(H, 1, 'en')); expect(shareVerses(W, [0], 'ar', 'en')).toMatch(/برواية ورش/); expect(shareVerses(H, [1], 'ar', 'en')).not.toMatch(/ورش/);
  });
  test('a saved place returns to the same verse after going and coming back', () => {
    for (let h = 0; h < H.count; h++) expect(placeIndex('hafs', { ayah: h })).toBe(h);
    for (let i = 0; i < W.count; i++) { const p = placeAt('warsh', i); expect(placeIndex('warsh', p)).toBe(i); expect(W.fromHafs(placeIndex('hafs', p))).toContain(i); }
  });
  test('pages: never ahead of what was read, at most one page behind', () => {
    for (const [a, b] of [['hafs', 'warsh'], ['warsh', 'hafs']] as [Riwaya, Riwaya][]) { let prev = 0; for (let p = 0; p <= 604; p++) { const q = convertPages(p, a, b); expect(q).toBeGreaterThanOrEqual(prev); expect(Math.abs(p - q)).toBeLessThanOrEqual(1); prev = q; } expect(convertPages(604, a, b)).toBe(604); expect(convertPages(0, a, b)).toBe(0); }
  });
  test('search answers in the numbering of the mushaf in use', () => {
    expect(searchIn(W, '2:285', 'en').ayat).toEqual([W.indexOf(2, 285)]); expect(searchIn(W, '2:286', 'en').ayat).toEqual([]); expect(searchIn(H, '2:286', 'en').ayat).toEqual([H.indexOf(2, 286)]);
    expect(searchIn(W, 'الحي القيوم', 'en').ayat).toContain(W.indexOf(2, 253)); expect(searchIn(W, 'العالمين', 'en').ayat).toContain(0); expect(searchIn(W, 'البقرة', 'en').surahs[0].count).toBe(285);
  });
});

describe('default riwaya', () => {
  test('Warsh in Algeria, Morocco, Tunisia, Libya and Mauritania; Hafs elsewhere', () => {
    expect(['DZ', 'MA', 'TN', 'LY', 'MR', 'dz'].map(defaultRiwaya)).toEqual(Array(6).fill('warsh')); expect(['SA', 'EG', 'FR', 'TR', 'ID', '', undefined].map((c) => defaultRiwaya(c))).toEqual(Array(7).fill('hafs'));
  });
  test.each([['DZ', 'warsh'], ['MA', 'warsh'], ['SA', 'hafs']])('choosing a city in %s selects %s for a new reader', (c, r) => { approve(); applyLocation(city(c)); expect(activeRiwaya(store().settings)).toBe(r); expect(store().settings.riwayaAuto).toBe(true); });
  test('a manual choice is never overridden by the country', () => { approve(); store().setRiwaya('hafs'); applyLocation(city('DZ')); expect(activeRiwaya(store().settings)).toBe('hafs'); store().setRiwaya('warsh'); applyLocation(city('SA')); expect(activeRiwaya(store().settings)).toBe('warsh'); });
  test('someone already reading is not moved without asking', () => { approve(); store().setLastRead({ ayah: 900 }); applyLocation(city('DZ')); expect(activeRiwaya(store().settings)).toBe('hafs'); expect(store().settings.riwayaAuto).toBe(true); });
  test('a Warsh text that is not approved is not shown, in Algeria either', () => {
    expect(isAvailable('warsh', store().settings)).toBe(false); applyLocation(city('DZ')); expect(activeRiwaya(store().settings)).toBe('hafs');
    store().setSettings({ riwaya: 'warsh', riwayaApproved: 'approval-of-another-text' }); expect(activeRiwaya(store().settings)).toBe('hafs'); expect(recitersNow().every((r) => r.riwaya === 'hafs')).toBe(true);
    approve(); expect(activeRiwaya(store().settings)).toBe('warsh'); store().setRiwaya('hafs', false); followCountry(); expect(activeRiwaya(store().settings)).toBe('warsh');
  });
});

describe('switching keeps personal data', () => {
  test('bookmarks, favourites, logs, cards and points are untouched; the place is converted', () => {
    approve(); const s = store(); s.toggleBookmark({ ayah: H.indexOf(2, 255) }); s.toggleBookmark({ ayah: H.indexOf(36, 1) }); s.toggleFavDhikr('sleep-2'); s.setLastRead({ ayah: H.indexOf(18, 23) }); s.addKhatma('x', 30); s.logKhatma(store().khatmas[0].id, 120);
    const before = JSON.parse(JSON.stringify(pickData(store()))); s.setRiwaya('warsh'); const w = store();
    for (const k of ['bookmarks', 'adhkarFav', 'pagesLog', 'lastRead', 'cards', 'xp', 'xpLog', 'adhkar'] as const) expect(w[k]).toEqual(before[k]);
    expect(w.khatmas[0].log).toEqual(before.khatmas[0].log); expect(w.khatmas[0].riwaya).toBe('warsh'); expect(Math.abs(w.khatmas[0].read - 120)).toBeLessThanOrEqual(1); expect(W.label(placeIndex('warsh', w.lastRead!), 'en')).toMatch(/18:23$|18:22$|18:24$/);
    s.setRiwaya('hafs'); expect(store().khatmas[0].read).toBe(120); expect(store().bookmarks).toEqual(before.bookmarks);
  });
  test('going back and forth never wears a khatma down, at any page', () => {
    for (let p = 0; p <= 604; p++) { let k: Khatma = { id: 'a', name: '', days: 30, start: '2026-01-01', read: p, log: {}, completed: null }; for (let n = 0; n < 6; n++) k = alignKhatma(k, n % 2 ? 'hafs' : 'warsh'); expect(k.read).toBe(p); }
    const done: Khatma = { id: 'd', name: '', days: 1, start: '2026-01-01', read: 604, log: {}, completed: '2026-01-02' }; expect(alignKhatma(done, 'warsh')).toBe(done);
    const k = alignKhatma({ ...done, completed: null, read: 50, log: { '2026-01-01': 4 } }, 'warsh'); expect(khatmaPlan(k, '2026-01-01').doneToday).toBe(4);
  });
  test('one verse is one bookmark, whichever half or neighbour it was saved from', () => {
    approve(); store().setRiwaya('warsh'); const a = placeAt('warsh', W.indexOf(2, 253)), b = placeAt('warsh', W.indexOf(2, 254)); expect(a.ayah).toBe(b.ayah); expect(samePlace(a, b)).toBe(false);
    store().toggleBookmark(a); store().toggleBookmark(b); expect(store().bookmarks).toHaveLength(2); store().toggleBookmark(a); expect(store().bookmarks.map((x) => x.w)).toEqual([b.w]);
    store().setRiwaya('hafs'); store().toggleBookmark({ ayah: H.indexOf(2, 255) }); expect(store().bookmarks).toHaveLength(0);
  });
  test('data of earlier versions opens in Hafs with everything in place', () => {
    const { riwaya, riwayaAuto, riwayaApproved, riwayaAsked, reciterWarsh, ...settings } = initialData().settings; const old = { ...initialData(), settings, khatmas: [{ id: 'k', name: 'x', days: 30, start: '2026-01-01', read: 77, log: {}, completed: null }], bookmarks: [{ ayah: 262, at: 'x' }], lastRead: { ayah: 262, at: 'x' } };
    expect(upgrade(old, 2)).toEqual(old); const d = sanitizeData(old)!; expect(d.settings.riwaya).toBe('hafs'); store().replaceAll(d); store().alignKhatmas(); expect(store().khatmas).toEqual(old.khatmas); expect(store().bookmarks).toEqual(old.bookmarks);
    expect([riwaya, riwayaAuto, riwayaApproved, riwayaAsked, reciterWarsh.startsWith('warsh/')]).toEqual(['hafs', true, '', '', true]);
  });
  test('two devices in different riwayat merge without losing either', () => {
    const k = (read: number, r?: Riwaya): Khatma => ({ id: 'k', name: 'x', days: 30, start: '2026-01-01', read, log: {}, completed: null, riwaya: r }); const l = { ...initialData(), khatmas: [k(100, 'warsh')], bookmarks: [{ ayah: 261, at: 'a', w: 260 }] }, r = { ...initialData(), khatmas: [k(150)], bookmarks: [{ ayah: 5, at: 'b' }] };
    const m = mergeData(l, r); expect(m.khatmas[0].riwaya).toBe('warsh'); expect(m.khatmas[0].read).toBe(convertPages(150, 'hafs', 'warsh')); expect(m.bookmarks).toHaveLength(2);
    const chosen = { ...initialData().settings, riwaya: 'warsh' as const, riwayaAuto: false }; expect(keepRiwaya(initialData().settings, chosen).riwaya).toBe('warsh'); expect(keepRiwaya(chosen, initialData().settings).riwaya).toBe('warsh');
  });
});

describe('recitation', () => {
  test('only reciters of the riwaya in use are offered, and none is replaced by another riwaya', () => {
    approve(); expect(recitersNow()).toHaveLength(12); expect(recitersNow().every((r) => r.riwaya === 'hafs' && !/warsh/i.test(r.id))).toBe(true);
    store().setRiwaya('warsh'); expect(recitersNow()).toHaveLength(3); expect(recitersNow().every((r) => r.riwaya === 'warsh' && r.id.startsWith('warsh/'))).toBe(true); expect(currentReciter()!.riwaya).toBe('warsh');
    store().setSettings({ reciterWarsh: 'Alafasy_128kbps' }); expect(currentReciter()!.riwaya).toBe('warsh');
    useRemote.setState({ reciters: RECITERS.filter((r) => r.riwaya === 'hafs') }); expect(currentReciter()).toBeUndefined(); expect(play([0, 1])).toBe(false); expect(usePlayer.getState().queue).toEqual([]);
  });
  test('the files of each reciter cover every verse of their mushaf, in order', () => {
    for (const r of RECITERS) { const m = mushafOf(r.riwaya); const seen = new Set<number>(); for (let s = 1; s <= 114; s++) { let prev = -1; for (const c of clipsOf(r, s)) for (const v of c.v) { expect(m.ref(v).s).toBe(s); expect(v).toBeGreaterThanOrEqual(prev); prev = v; seen.add(v); } } expect(seen.size).toBe(m.count); }
    const files = (id: string) => { const r = RECITERS.find((x) => x.id.includes(id))!; return Array.from({ length: 114 }, (_, i) => clipsOf(r, i + 1).length).reduce((a, b) => a + b); };
    expect([files('Alafasy'), files('yassin'), files('aldosary'), files('warsh_Abdul')]).toEqual([6236, 6236, 6236, 6214]);
  });
  test('verse numbers of the file and of the mushaf are matched, not assumed equal', () => {
    const f = (id: string, s: number, a: number) => clipsFor(RECITERS.find((x) => x.id.includes(id))!, [W.indexOf(s, a)]).map((c) => ayahFile(c.s, c.a));
    expect(f('yassin', 2, 1)).toEqual(['002001.mp3', '002002.mp3']); expect(f('yassin', 2, 285)).toEqual(['002286.mp3']); expect(f('aldosary', 2, 254)).toEqual(['002255.mp3']);
    expect(f('warsh_Abdul', 2, 1)).toEqual(['002001.mp3']); expect(f('warsh_Abdul', 2, 254)).toEqual(['002254.mp3']);
    expect(f('warsh_Abdul', 26, 210)).toEqual(['026210.mp3', '026211.mp3']); expect(f('warsh_Abdul', 26, 226)).toEqual(['026227.mp3']); expect(f('warsh_Abdul', 67, 9)).toEqual(['067009.mp3']); expect(f('warsh_Abdul', 67, 10)).toEqual(['067009.mp3']); expect(f('warsh_Abdul', 67, 31)).toEqual(['067030.mp3']);
    const kursi = clipsFor(RECITERS.find((x) => x.id.includes('yassin'))!, [W.indexOf(2, 253), W.indexOf(2, 254)]); expect(kursi).toHaveLength(1); expect(kursi[0].v).toEqual([W.indexOf(2, 253), W.indexOf(2, 254)]);
    expect(ayahUrl(RECITERS.at(-1)!, 1, 1)).toBe('https://everyayah.com/data/warsh/warsh_Abdul_Basit_128kbps/001001.mp3');
  });
});

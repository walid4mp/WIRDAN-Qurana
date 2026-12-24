import { pageUrl, trusted } from '../lib/links';
import { canShow, DEFAULT_ADS, PROTECTED, type Placement } from '../ads';
import { CITIES, cityLoc } from '../lib/cities';
import { timesFor } from '../lib/prayer';
import { buildQuiz, generated, isCorrect, optionOrder, rng } from '../lib/quiz';
import { SURAHS } from '../lib/quran';
import { useRemote } from '../lib/remote';
import { ayahUrl, RECITERS } from '../lib/reciters';
import { outgoing } from '../lib/sync';
import { plan } from '../lib/schedule';
import { initialData, khatmaPlan, levelOf, pickData, upgrade, sanitizeData, streak, todayKey, TOTAL_PAGES, useStore, type Khatma } from '../lib/store';
import { mergeData } from '../lib/sync';
import { addDays } from '../lib/time';
import { parseWeather } from '../lib/weather';
import { parseBackup } from '../ui/backup';
jest.mock('expo-router', () => ({ usePathname: () => '/' }));
const algiers = cityLoc(CITIES.find((c) => c.n[2] === 'Algiers')!, 'ar'); const S = () => useStore.getState();
beforeEach(() => useStore.setState(initialData()));

describe('ads', () => {
  const on = { enabled: true, testMode: true, placements: { more_bottom: true, weather_bottom: true, gallery_feed: true, quiz_result: true, articles_feed: true }, units: {}, minIntervalSec: 0 }; const ps = Object.keys(on.placements) as Placement[];
  test('are off by default everywhere', () => { expect(DEFAULT_ADS.enabled).toBe(false); expect(useRemote.getState().ads.enabled).toBe(false); for (const p of ps) expect(canShow({ config: DEFAULT_ADS, placement: p, path: '/more', hasProvider: true, nearPrayer: false, audioPlaying: false })).toBe(false); });
  test('never appear on worship screens even when switched on', () => { for (const path of ['/', '/quran', '/reader/2', '/adhkar', '/adhkar/morning', '/prayer', '/prayer-settings', '/adhan', '/khatma', '/ramadan', '/qibla']) { expect(PROTECTED.some((r) => r.test(path))).toBe(true); for (const p of ps) expect(canShow({ config: on, placement: p, path, hasProvider: true, nearPrayer: false, audioPlaying: false })).toBe(false); } expect(canShow({ config: on, placement: 'more_bottom', path: '/more', hasProvider: true, nearPrayer: false, audioPlaying: false })).toBe(true); expect(canShow({ config: on, placement: 'more_bottom', path: '/more', hasProvider: false, nearPrayer: false, audioPlaying: false })).toBe(false); });
});
describe('khatma', () => {
  test.each([7, 15, 30, 60])('%i-day plan finishes exactly on time', (days) => { S().addKhatma('x', days); let k: Khatma = S().khatmas[0]; for (let i = 0; i < days; i++) { const day = addDays(k.start, i); const p = khatmaPlan(k, day); expect(p.from).toBe(k.read + 1); k = { ...k, read: k.read + p.target, log: { ...k.log, [day]: p.target } }; } expect(k.read).toBe(TOTAL_PAGES); });
  test('logging, undoing, completing and XP', () => { S().addKhatma('x', 30); const id = S().khatmas[0].id; S().logKhatma(id, 20); expect(S().khatmas[0].read).toBe(20); S().logKhatma(id, -5); expect([S().khatmas[0].read, S().pagesLog[todayKey()]]).toEqual([15, 15]); S().logKhatma(id, -999); expect(S().khatmas[0].read).toBe(0); S().logKhatma(id, 9999); expect(S().khatmas[0]).toMatchObject({ read: 604, completed: todayKey() }); const xp = S().xp; S().logKhatma(id, -4); expect(S().khatmas[0].completed).toBeNull(); S().logKhatma(id, 4); expect(S().xp).toBe(xp); });
  test('missed days are spread, two khatmas are independent', () => { const k: Khatma = { id: 'a', name: '', days: 30, start: '2026-01-01', read: 0, log: {}, completed: null }; expect(khatmaPlan(k, '2026-01-01').target).toBe(21); expect(khatmaPlan(k, '2026-01-11')).toMatchObject({ target: 31, late: true, daysLeft: 20 }); expect(khatmaPlan(k, '2026-05-01')).toMatchObject({ target: 604, daysLeft: 1 }); });
});
test('dhikr counter stops at its target and rewards once', () => { for (let i = 0; i < 5; i++) S().countDhikr('d', 3); expect(S().adhkar[todayKey()].d).toBe(3); expect(S().xp).toBe(2); S().resetDhikr('d'); for (let i = 0; i < 3; i++) S().countDhikr('d', 3); expect(S().xp).toBe(2); });
test('challenges, streaks and levels', () => { S().startChallenge('c'); const d = todayKey(); S().checkChallenge('c', d, 2); S().checkChallenge('c', addDays(d, 1), 2); expect(S().challenges.c.completed).toBeTruthy(); S().checkChallenge('c', d, 2); expect(S().challenges.c.completed).toBeNull(); expect(streak({ '2026-01-01': 1, '2026-01-02': 1, '2026-01-03': 1 }, '2026-01-04')).toBe(3); expect(streak({ '2026-01-01': 1 }, '2026-01-04')).toBe(0); expect(levelOf(0)).toMatchObject({ level: 1, into: 0, need: 50 }); expect(levelOf(50).level).toBe(2); });
describe('quiz', () => {
  test('daily is the same for everyone, exam fits its category', () => { const a = buildQuiz('daily', { key: '2026-12-23' }); expect(a).toEqual(buildQuiz('daily', { key: '2026-12-23' })); expect(a).toHaveLength(5); expect(a).not.toEqual(buildQuiz('daily', { key: '2026-12-24' })); expect(buildQuiz('weekly', { key: '2026-12-23' })).toHaveLength(12); const e = buildQuiz('exam', { key: '2026-12-23', cat: 'seerah', seed: 1 }); expect(e.length).toBeGreaterThanOrEqual(10); expect(e.every((q) => q.cat === 'seerah')).toBe(true); expect(buildQuiz('exam', { key: '2026-12-23', cat: 'quran', seed: 1 })).toHaveLength(20); expect(new Set(buildQuiz('practice', { key: '2026-12-23', seed: 9 }).map((q) => q.id)).size).toBe(10); });
  test('computed questions are right by construction', () => { for (const q of generated(60, rng(7))) { expect(new Set(q.options!.map((o) => o[0])).size).toBe(4); const m = /^gen-count-(\d+)/.exec(q.id); if (m) expect(q.options![0][0]).toBe(String(SURAHS[+m[1] - 1].count)); expect(isCorrect(q, 0)).toBe(true); expect(isCorrect(q, 2)).toBe(false); expect(optionOrder(q, rng(1)).sort()).toEqual([0, 1, 2, 3]); } });
});
describe('notifications', () => {
  const now = new Date('2026-12-23T04:00:00Z'); const base = () => { const d = initialData(); d.settings = { ...d.settings, location: algiers, method: 'Algeria', notifications: true, lang: 'ar' }; return d; };
  test('five prayers a day at the exact time, sorted and unique', () => { const d = base(); const p = plan(d, now, 3); const pr = p.filter((x) => x.id.startsWith('p-')); expect(pr).toHaveLength(15); expect(+pr[0].at).toBe(+timesFor('2026-12-23', algiers, d.settings).fajr); expect(new Set(p.map((x) => x.id)).size).toBe(p.length); expect([...p].sort((a, b) => +a.at - +b.at)).toEqual(p); expect(pr.find((x) => x.id === 'p-2026-12-25-dhuhr')!.title).toContain('الجمعة'); expect(pr.every((x) => x.exact)).toBe(true); });
  test('prayers are announced with the adhan, and old saves are moved to it once', () => {
    const d = base(); expect(plan(d, now, 1).filter((x) => x.id.startsWith('p-')).every((x) => x.sound === 'adhan')).toBe(true);
    const old = pickData(S()); old.settings = { ...old.settings, adhan: 'a1', prayers: { ...d.settings.prayers, fajr: { on: true, pre: 10, sound: 'default' }, asr: { on: true, pre: 0, sound: 'silent' } } };
    const up = upgrade(old, 1).settings; expect(up.prayers.fajr).toEqual({ on: true, pre: 10, sound: 'adhan' }); expect(up.prayers.asr.sound).toBe('silent'); expect(up.adhan).toBe('local');
    expect(upgrade(old, 2).settings.prayers.fajr.sound).toBe('default'); expect(upgrade({}, 1)).toEqual({});
  });
  test('every alert sound is packed with the app', () => {
    const { existsSync } = jest.requireActual('fs'); const listed: string[] = jest.requireActual('../../app.json').expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications')[1].sounds;
    for (const f of ['adhan.mp3', 'takbir.wav', 'chime.wav', 'bell.wav', 'dawn.wav']) { expect(listed).toContain(`./assets/sounds/${f}`); expect(existsSync(`${__dirname}/../../assets/sounds/${f}`)).toBe(true); }
  });
  test('per-prayer switch, pre-alert and sound', () => { const d = base(); d.settings.prayers = { ...d.settings.prayers, asr: { on: false, pre: 10, sound: 'bell' }, isha: { on: true, pre: 15, sound: 'bell' } }; const p = plan(d, now, 1); expect(p.some((x) => x.id.endsWith('asr'))).toBe(false); const i = p.find((x) => x.id === 'p-2026-12-23-isha')!, q = p.find((x) => x.id === 'q-2026-12-23-isha')!; expect(+i.at - +q.at).toBe(15 * 6e4); expect(i.sound).toBe('bell'); });
  test('nothing when off, alarms still ring, days respected', () => { const d = base(); d.settings.notifications = false; expect(plan(d, now, 7)).toEqual([]); d.alarms = d.alarms.map((a) => ({ ...a, on: a.id === 'fajr' || a.id === 'quran', days: a.id === 'quran' ? [5] : [] })); const p = plan(d, now, 7); expect(p.filter((x) => x.id.startsWith('a-fajr'))).toHaveLength(7); const q = p.filter((x) => x.id.startsWith('a-quran')); expect(q).toHaveLength(1); expect(q[0].at.getDay()).toBe(5); });
  test('imsak alert only inside Ramadan', () => { const d = base(); expect(plan(d, now, 5).some((x) => x.id.startsWith('im-'))).toBe(false); expect(plan(d, new Date('2027-02-10T00:00:00Z'), 5).filter((x) => x.id.startsWith('im-'))).toHaveLength(5); });
});
test('merge keeps progress from both devices', () => { const a = pickData(S()), b = pickData(S()); a.xpLog = { '2026-01-01': 10, '2026-01-02': 5 }; b.xpLog = { '2026-01-01': 7, '2026-01-03': 9 }; b.bookmarks = [{ ayah: 5, at: 'x' }]; a.bookmarks = [{ ayah: 9, at: 'x' }]; const k = { id: 'k', name: '', days: 30, start: '2026-01-01', log: {}, completed: null }; a.khatmas = [{ ...k, read: 10 }]; b.khatmas = [{ ...k, read: 40 }]; const m = mergeData(a, b); expect(m.xp).toBe(24); expect(m.bookmarks).toHaveLength(2); expect(m.khatmas[0].read).toBe(40); });
test('backup round trip and damaged files', () => { S().addKhatma('ختمة', 30); const d = pickData(S()); expect(parseBackup(JSON.stringify({ app: 'wirdan', data: d }))).toEqual(d); for (const bad of ['{}', '[]', 'null', '{"app":"wirdan","data":{"xp":"many"}}', 'nope']) expect(() => parseBackup(bad)).toThrow(); const s = sanitizeData({ ...d, khatmas: 'x', xp: '9', settings: { lang: 5, theme: 'dark' } })!; expect(s.khatmas).toEqual([]); expect(s.xp).toBe(0); expect(s.settings).toMatchObject({ lang: 'ar', theme: 'dark' }); });
test('weather parsing refuses bad answers; reciter links are well formed', () => { expect(() => parseWeather({}, '')).toThrow(); const w = parseWeather({ current: { temperature_2m: 20, apparent_temperature: 19, relative_humidity_2m: 40, wind_speed_10m: 5, weather_code: 0, is_day: 1 }, daily: { time: ['2026-01-01'], weather_code: [1], temperature_2m_max: [22], temperature_2m_min: [11] } }, 'now'); expect(w.daily[0]).toEqual({ key: '2026-01-01', code: 1, max: 22, min: 11, rain: 0 }); expect(ayahUrl(RECITERS[0], 2, 255)).toBe('https://everyayah.com/data/Alafasy_128kbps/002255.mp3'); });
test('a new route is registered behind onboarding', () => {
  const { readdirSync, readFileSync } = jest.requireActual('fs'); const dir = `${__dirname}/../app`; const src = readFileSync(`${dir}/_layout.tsx`, 'utf8');
  const routes = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx') && !/_layout|^\(tabs\)|onboarding|\+not-found/.test(f)).map((f) => f.slice(0, -4)); expect(routes.length).toBeGreaterThan(20);
  for (const r of routes) expect(src).toContain(r === 'adhan' ? 'name="adhan"' : `'${r}'`);
});
test('sync starts for someone who signs in after opening the app signed out', async () => {
  const api = jest.requireActual('../lib/api'); const { syncNow } = jest.requireActual('../lib/sync'); await syncNow(); api.useSession.setState({ user: { id: '1', email: 'a@b.c', name: 'A', showOnBoard: false } });
  await expect(syncNow()).rejects.toMatchObject({ code: 'no_server' }); api.useSession.setState({ user: null });
});
test('the city list starts with the phone’s own country, and search ignores accents', () => { const { searchCities } = jest.requireActual('../lib/cities'); const l = searchCities(''); expect(l).toHaveLength(CITIES.length); expect(l[0].country).toBe('DZ'); expect(searchCities('الجزاير').length + searchCities('alger').length).toBeGreaterThan(0); expect(searchCities('Médine')[0].country).toBe('SA'); expect(searchCities('medine')[0].country).toBe('SA'); });

describe('official links', () => {
  test('one address per page and language, on whsto.com only', () => {
    expect(pageUrl('privacy', 'ar')).toBe('https://whsto.com/apps/wirdan/privacy/'); expect(pageUrl('delete-account', 'fr')).toBe('https://whsto.com/fr/apps/wirdan/delete-account/'); expect(pageUrl('app', 'en')).toBe('https://whsto.com/en/apps/wirdan/'); expect(pageUrl('whsto', 'ar')).toBe('https://whsto.com/');
    for (const p of ['app', 'privacy', 'terms', 'delete-account', 'support', 'whsto'] as const) for (const l of ['ar', 'fr', 'en'] as const) expect(trusted(pageUrl(p, l))).toBe(true);
    for (const bad of ['http://whsto.com/', 'https://whsto.com.evil.io/', 'https://evil.io/whsto.com', 'https://a:b@whsto.com/', 'https://whsto.com:8443/', 'javascript:alert(1)', 'intent://whsto.com', '']) expect(trusted(bad)).toBe(false);
  });
});
test('an account receives only an approximate position', () => {
  const d = initialData(); d.settings.location = { lat: 36.753768, lon: 3.058756, tz: 'Africa/Algiers', name: 'الجزائر', country: 'DZ' };
  expect(outgoing(d).settings.location).toMatchObject({ lat: 36.75, lon: 3.06, name: 'الجزائر' }); expect(d.settings.location.lat).toBe(36.753768);
});

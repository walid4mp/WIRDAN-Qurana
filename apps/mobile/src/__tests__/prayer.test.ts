import { CITIES, cityLoc } from '../lib/cities';
import { hijri, hijriToKey, ramadanInfo } from '../lib/hijri';
import { METHODS, methodForCountry, PRAYERS, prayerState, qiblaBearing, timesFor, type MethodId, type PrayerSettings } from '../lib/prayer';
import { addDays, clock, dayKey, diffDays, weekday } from '../lib/time';
const S: PrayerSettings = { method: 'MuslimWorldLeague', madhab: 'shafi', highLat: 'auto', adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, hijriAdj: 0, customFajr: 18, customIsha: 17 };
const city = (n: string) => cityLoc(CITIES.find((c) => c.n[2] === n)!, 'en'); const mins = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
test('every method and city gives an ordered, valid day', () => {
  for (const c of CITIES) for (const key of ['2026-03-20', '2026-06-21', '2026-12-21']) { const t = timesFor(key, cityLoc(c, 'en'), { ...S, method: methodForCountry(c.country) }); const v = PRAYERS.map((p) => +t[p]); expect([c.n[2], key, v.every((x, i) => !isNaN(x) && (!i || x > v[i - 1]))]).toEqual([c.n[2], key, true]); }
  for (const m of Object.keys(METHODS) as MethodId[]) expect(+timesFor('2026-01-10', city('Algiers'), { ...S, method: m }).fajr).toBeGreaterThan(0);
});
test('solar times agree with an independent NOAA calculation', () => {
  // Independent formula (NOAA solar equations), not the adhan library.
  const noaa = (key: string, lat: number, lon: number) => { const [y, m, d] = key.split('-').map(Number); const n = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5; const g = ((2 * Math.PI) / 365) * (n - 0.5); const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g); const r = Math.PI / 180; const ha = Math.acos(Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(dec)) - Math.tan(lat * r) * Math.tan(dec)) / r; const noon = 720 - 4 * lon - eq; return [noon - 4 * ha, noon, noon + 4 * ha]; };
  for (const n of ['Algiers', 'Makkah', 'Paris', 'Montreal']) for (const key of ['2026-01-15', '2026-04-15', '2026-07-15', '2026-10-15']) { const l = city(n); const t = timesFor(key, l, { ...S, method: 'Custom' }); const z = noaa(key, l.lat, l.lon); const base = Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8)); [t.sunrise, t.dhuhr, t.maghrib].forEach((x, i) => expect(Math.abs((+x - base) / 6e4 - z[i])).toBeLessThan(3)); }
});
test('high latitudes: the real Fajr angle is used while the sun reaches it, and times stay valid in summer', () => {
  const p = city('Paris'); expect(clock(timesFor('2026-04-15', p, S).fajr, p.tz, false)).toBe('05:01'); const j = timesFor('2026-06-21', p, S); expect(+j.fajr).toBeLessThan(+j.sunrise - 60 * 6e4); expect(+j.isha).toBeGreaterThan(+j.maghrib + 60 * 6e4);
});
test('Hanafi Asr is later, manual minutes and Ramadan Umm al-Qura apply', () => {
  const l = city('Algiers'); const a = timesFor('2026-05-01', l, S), b = timesFor('2026-05-01', l, { ...S, madhab: 'hanafi', adjust: { ...S.adjust, maghrib: 3 } }); expect(+b.asr).toBeGreaterThan(+a.asr); expect(+b.maghrib - +a.maghrib).toBe(180000);
  const mk = city('Makkah'); const gap = (k: string) => { const t = timesFor(k, mk, { ...S, method: 'UmmAlQura' }); return Math.round((+t.isha - +t.maghrib) / 6e4); }; expect(gap('2027-02-20')).toBe(120); expect(gap('2026-12-20')).toBe(90);
});
test('daylight saving and foreign time zones', () => {
  const p = city('Paris'); const d = (k: string) => mins(clock(timesFor(k, p, S).dhuhr, p.tz, false)); expect(d('2027-03-28') - d('2027-03-27')).toBeGreaterThan(55);
  expect(clock(new Date('2026-07-01T12:00:00Z'), 'Africa/Algiers', false)).toBe('13:00'); expect(clock(new Date('2026-07-01T12:00:00Z'), 'Africa/Algiers', true)).toBe('1:00 PM'); expect(clock(new Date(NaN), 'UTC', false)).toBe('--:--');
});
test('prayer state crosses midnight', () => {
  const l = city('Algiers'); const st = prayerState(new Date('2026-12-23T23:30:00Z'), l, S); expect([st.current, st.next]).toEqual(['isha', 'fajr']); expect(dayKey(st.nextAt, l.tz)).toBe('2026-12-24');
  const t = timesFor('2026-12-23', l, S); expect(prayerState(new Date(+t.dhuhr), l, S).current).toBe('dhuhr'); expect(prayerState(new Date(+t.dhuhr - 1), l, S).current).toBe('sunrise');
});
test('Qibla bearings', () => { expect(qiblaBearing(city('Algiers'))).toBeCloseTo(105, 0); expect(Math.abs(qiblaBearing(city('Paris')) - 119)).toBeLessThan(1.5); expect(Math.abs(qiblaBearing(city('New York')) - 58.5)).toBeLessThan(1.5); });
test('Hijri calendar and Ramadan only when it is Ramadan', () => {
  expect(hijri('2026-02-18')).toMatchObject({ y: 1447, m: 9, d: 1 }); expect(hijriToKey(1448, 9, 1)).toBe('2027-02-08'); for (let k = '2026-01-01', i = 0; i < 700; i++, k = addDays(k, 1)) { const h = hijri(k); expect(hijriToKey(h.y, h.m, h.d)).toBe(k); expect(ramadanInfo(k).active).toBe(h.m === 9); }
  const r = ramadanInfo('2026-12-23'); expect(r).toMatchObject({ active: false, daysUntil: 47, year: 1448, startKey: '2027-02-08', lastTen: false }); expect(ramadanInfo('2027-02-28')).toMatchObject({ active: true, day: 21, lastTen: true }); expect(ramadanInfo('2027-03-10')).toMatchObject({ active: false, eid: hijri('2027-03-10').d === 1 }); expect(ramadanInfo('2027-02-08', -1).active).toBe(false);
  expect(diffDays('2026-12-31', '2027-01-01')).toBe(1); expect(weekday('2026-12-25')).toBe(5);
});

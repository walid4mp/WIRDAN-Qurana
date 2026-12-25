/** Talks to the real services with the app's own addresses, parsers and calculations. Run: npm run test:live */
import { request } from 'https';
import { ADHANS } from '../src/lib/adhans';
import { ADHKAR } from '../src/lib/adhkar';
import { CITIES, cityLoc } from '../src/lib/cities';
import { hijri } from '../src/lib/hijri';
import { timesFor, type MethodId, type PrayerSettings } from '../src/lib/prayer';
import { mushafOf } from '../src/lib/mushaf';
import { ayahUrl, clipsFor, clipsOf, RECITERS } from '../src/lib/reciters';
import { clock } from '../src/lib/time';
import { parseWeather } from '../src/lib/weather';
const get = (url: string, method = 'GET'): Promise<{ status: number; type: string; size: number; json: () => any }> => new Promise((ok, no) => { const r = request(url, { method, headers: { 'user-agent': 'wirdan-ci' }, timeout: 20000 }, (x) => { if ([301, 302, 307, 308].includes(x.statusCode!)) { x.resume(); get(new URL(x.headers.location!, url).href, method).then(ok, no); return; } const c: Buffer[] = []; x.on('data', (d) => c.push(d)); x.on('end', () => ok({ status: x.statusCode!, type: x.headers['content-type'] ?? '', size: +(x.headers['content-length'] ?? 0), json: () => JSON.parse(Buffer.concat(c).toString()) })); }); r.on('timeout', () => r.destroy(new Error(`timeout ${url}`))); r.on('error', no); r.end(); });
/** The public AlAdhan service limits bursts, so refused calls wait and try again. */
const polite = async (url: string) => { for (let i = 0; ; i++) { const r = await get(url); if (r.status !== 429 || i > 5) return r; await new Promise((x) => setTimeout(x, 3000)); } };
const audio = async (urls: string[]) => { const bad: string[] = []; const q = [...urls]; await Promise.all(Array.from({ length: 6 }, async () => { for (let u = q.shift(); u; u = q.shift()) { const r = await get(u, 'HEAD').catch((e) => ({ status: 0, type: String(e), size: 0 })); if (r.status !== 200 || !/audio|octet-stream/.test(r.type) || r.size < 2000) bad.push(`${u} -> ${r.status} ${r.type} ${r.size}`); } })); return bad; };
// Asked through the app's own file lists: the riwayat number verses differently, and surahs 26 and 67 of one Warsh recording are cut in their own way.
test('every reciter has the first, longest, middle and last verses', async () => { expect(await audio(RECITERS.flatMap((r) => [1, 2, 18, 26, 36, 55, 67, 114].flatMap((s) => { const c = clipsOf(r, s); return [c[0], c[c.length >> 1], c.at(-1)!].map((x) => ayahUrl(r, x.s, x.a)); }).concat(clipsFor(r, mushafOf(r.riwaya).fromHafs(mushafOf('hafs').indexOf(2, 282))).map((x) => ayahUrl(r, x.s, x.a)))))).toEqual([]); });
test('adhan recordings', async () => { expect(await audio(ADHANS.flatMap((a) => a.url ?? []))).toEqual([]); });
test('adhkar recordings', async () => { const u = [...new Set(ADHKAR.map((d) => d.audio).filter((x): x is string => !!x))]; console.log(`${u.length} adhkar recordings`); expect(await audio(u)).toEqual([]); });
test('weather and city search', async () => {
  const w = parseWeather((await get('https://api.open-meteo.com/v1/forecast?latitude=36.75&longitude=3.06&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7')).json(), 'now'); console.log('Algiers now', w.temp, w.humidity, w.wind, w.code); expect(w.daily).toHaveLength(7); expect(w.temp).toBeGreaterThan(-15); expect(w.temp).toBeLessThan(55); expect(typeof w.humidity).toBe('number');
  const g = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=10&format=json&language=ar&name=${encodeURIComponent('تلمسان')}`)).json(); expect(g.results[0]).toMatchObject({ country_code: 'DZ', timezone: 'Africa/Algiers' });
});
// Asr may differ by three: for London on 2026-10-15 a direct solar calculation gives 15:32.5, between the app's 15:31 and the service's 15:34.
test('prayer times agree with the AlAdhan service within two minutes, Asr within three', async () => {
  const cases: [string, MethodId, number][] = [['Algiers', 'Algeria', 19], ['Makkah', 'UmmAlQura', 4], ['Cairo', 'Egyptian', 5], ['Istanbul', 'MuslimWorldLeague', 3], ['Paris', 'MuslimWorldLeague', 3], ['Casablanca', 'MuslimWorldLeague', 3], ['London', 'MuslimWorldLeague', 3]]; const off: string[] = []; let compared = 0;
  for (const [n, m, id] of cases) { const l = cityLoc(CITIES.find((c) => c.n[2] === n)!, 'en'); const s: PrayerSettings = { method: m, madhab: 'shafi', highLat: 'auto', adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, hijriAdj: 0, customFajr: 18, customIsha: 17 };
    for (const key of ['2026-01-15', '2026-04-15', '2026-06-15', '2026-10-15']) { const [y, mo, d] = key.split('-'); const j = (await polite(`https://api.aladhan.com/v1/timings/${d}-${mo}-${y}?latitude=${l.lat}&longitude=${l.lon}&method=${id}&timezonestring=${encodeURIComponent(l.tz)}`)).json().data.timings; const t = timesFor(key, l, s); for (const [p, k] of [['fajr', 'Fajr'], ['sunrise', 'Sunrise'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']] as const) { const min = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5); const diff = min(clock(t[p], l.tz, false)) - min(j[k]); compared++; if (Math.abs(diff) > (p === 'asr' ? 3 : 2)) off.push(`${n} ${key} ${p}: app ${clock(t[p], l.tz, false)}, service ${j[k]}`); } } }
  console.log(`${compared} times compared`); expect(off).toEqual([]);
});
test('Hijri dates agree with the Umm al-Qura service', async () => { for (const [g, k] of [['18-02-2026', '2026-02-18'], ['08-02-2027', '2027-02-08'], ['23-12-2026', '2026-12-23']]) { const r = await polite(`https://api.aladhan.com/v1/gToH/${g}?calendarMethod=UAQ`); const h = r.json().data?.hijri; if (!h) throw new Error(`HTTP ${r.status} ${JSON.stringify(r.json()).slice(0, 200)}`); expect([+h.year, h.month.number, +h.day]).toEqual((({ y, m, d }) => [y, m, d])(hijri(k))); } });

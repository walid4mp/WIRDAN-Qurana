import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Qibla, SunnahTimes } from 'adhan';
import { addDays, dayKey, parseKey } from './time';
import { hijri } from './hijri';

export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type Prayer = (typeof PRAYERS)[number];
export type Salah = Exclude<Prayer, 'sunrise'>;
export const SALAHS: Salah[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_NAMES: Record<Prayer, readonly [string, string, string]> = {
  fajr: ['الفجر', 'Fajr', 'Fajr'], sunrise: ['الشروق', 'Lever du soleil', 'Sunrise'], dhuhr: ['الظهر', 'Dhouhr', 'Dhuhr'],
  asr: ['العصر', 'Asr', 'Asr'], maghrib: ['المغرب', 'Maghrib', 'Maghrib'], isha: ['العشاء', 'Icha', 'Isha'],
};
export interface Loc { lat: number; lon: number; name: string; tz: string; country?: string; auto?: boolean }
export type Adjust = Record<Prayer, number>;
export interface PrayerSettings { method: MethodId; madhab: 'shafi' | 'hanafi'; highLat: 'auto' | 'middle' | 'seventh' | 'angle'; adjust: Adjust; hijriAdj: number; customFajr: number; customIsha: number }

const angles = (f: number, i: number) => () => new CalculationParameters(null, f, i);
export const METHODS = {
  MuslimWorldLeague: { p: CalculationMethod.MuslimWorldLeague, n: ['رابطة العالم الإسلامي', 'Ligue islamique mondiale', 'Muslim World League'], a: '18° / 17°' },
  Egyptian: { p: CalculationMethod.Egyptian, n: ['الهيئة المصرية العامة للمساحة', 'Autorité égyptienne', 'Egyptian General Authority'], a: '19.5° / 17.5°' },
  UmmAlQura: { p: CalculationMethod.UmmAlQura, n: ['أم القرى – مكة المكرمة', 'Oum al-Qoura (La Mecque)', 'Umm al-Qura (Makkah)'], a: '18.5° / 90 min' },
  Karachi: { p: CalculationMethod.Karachi, n: ['جامعة العلوم الإسلامية بكراتشي', 'Université de Karachi', 'University of Karachi'], a: '18° / 18°' },
  Dubai: { p: CalculationMethod.Dubai, n: ['دبي', 'Dubaï', 'Dubai'], a: '18.2° / 18.2°' },
  Kuwait: { p: CalculationMethod.Kuwait, n: ['الكويت', 'Koweït', 'Kuwait'], a: '18° / 17.5°' },
  Qatar: { p: CalculationMethod.Qatar, n: ['قطر', 'Qatar', 'Qatar'], a: '18° / 90 min' },
  Algeria: { p: angles(18, 17), n: ['الجزائر', 'Algérie', 'Algeria'], a: '18° / 17°' },
  Morocco: { p: angles(19, 17), n: ['المغرب', 'Maroc', 'Morocco'], a: '19° / 17°' },
  Tunisia: { p: angles(18, 18), n: ['تونس', 'Tunisie', 'Tunisia'], a: '18° / 18°' },
  Jordan: { p: angles(18, 18), n: ['الأردن', 'Jordanie', 'Jordan'], a: '18° / 18°' },
  Turkey: { p: CalculationMethod.Turkey, n: ['رئاسة الشؤون الدينية – تركيا', 'Diyanet (Turquie)', 'Diyanet (Turkey)'], a: '18° / 17°' },
  Tehran: { p: CalculationMethod.Tehran, n: ['معهد الجيوفيزياء – طهران', 'Téhéran (géophysique)', 'Tehran (Geophysics)'], a: '17.7° / 14°' },
  Singapore: { p: CalculationMethod.Singapore, n: ['سنغافورة وماليزيا وإندونيسيا', 'Singapour, Malaisie, Indonésie', 'Singapore, Malaysia, Indonesia'], a: '20° / 18°' },
  NorthAmerica: { p: CalculationMethod.NorthAmerica, n: ['أمريكا الشمالية (ISNA)', 'Amérique du Nord (ISNA)', 'North America (ISNA)'], a: '15° / 15°' },
  MoonsightingCommittee: { p: CalculationMethod.MoonsightingCommittee, n: ['لجنة رؤية الهلال', 'Moonsighting Committee', 'Moonsighting Committee'], a: '18° / 18°' },
  France12: { p: angles(12, 12), n: ['فرنسا (زاوية 12)', 'France – UOIF (12°)', 'France – UOIF (12°)'], a: '12° / 12°' },
  France18: { p: angles(18, 17), n: ['فرنسا – مسجد باريس الكبير', 'Grande Mosquée de Paris', 'Grand Mosque of Paris'], a: '18° / 17°' },
  Russia: { p: angles(16, 15), n: ['روسيا', 'Russie', 'Russia'], a: '16° / 15°' },
  Custom: { p: angles(18, 17), n: ['زوايا مخصصة', 'Angles personnalisés', 'Custom angles'], a: '' },
} as const;
export type MethodId = keyof typeof METHODS;
const BY_COUNTRY: Record<string, MethodId> = { DZ: 'Algeria', MA: 'Morocco', TN: 'Tunisia', JO: 'Jordan', EG: 'Egyptian', LY: 'Egyptian', SD: 'Egyptian', SA: 'UmmAlQura', YE: 'UmmAlQura', BH: 'UmmAlQura', AE: 'Dubai', KW: 'Kuwait', QA: 'Qatar', TR: 'Turkey', IR: 'Tehran', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', US: 'NorthAmerica', CA: 'NorthAmerica', GB: 'MoonsightingCommittee', FR: 'France12', RU: 'Russia' };
export const methodForCountry = (cc?: string): MethodId => BY_COUNTRY[cc ?? ''] ?? 'MuslimWorldLeague';

export type DayTimes = Record<Prayer, Date> & { key: string; imsak: Date; midnight: Date; lastThird: Date };

export function timesFor(key: string, loc: Loc, s: PrayerSettings): DayTimes {
  const { y, m, d } = parseKey(key);
  const c = new Coordinates(loc.lat, loc.lon);
  const p = METHODS[s.method].p();
  if (s.method === 'Custom') { p.fajrAngle = s.customFajr; p.ishaAngle = s.customIsha; }
  // Umm al-Qura delays Isha to 120 minutes after Maghrib during Ramadan.
  if (s.method === 'UmmAlQura' && hijri(key, s.hijriAdj).m === 9) p.ishaInterval = 120;
  p.madhab = s.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  // The library's own recommendation cuts the night into sevenths above 48°, which moves Fajr about half an hour later than its real
  // angle in Paris in spring. This rule keeps the real angle whenever the sun reaches it.
  p.highLatitudeRule = { auto: Math.abs(loc.lat) > 48 ? HighLatitudeRule.TwilightAngle : HighLatitudeRule.MiddleOfTheNight, middle: HighLatitudeRule.MiddleOfTheNight, seventh: HighLatitudeRule.SeventhOfTheNight, angle: HighLatitudeRule.TwilightAngle }[s.highLat];
  p.adjustments = { ...s.adjust };
  const t = new PrayerTimes(c, new Date(y, m - 1, d), p);
  const sun = new SunnahTimes(t);
  return { key, fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha, imsak: new Date(+t.fajr - 10 * 6e4), midnight: sun.middleOfTheNight, lastThird: sun.lastThirdOfTheNight };
}

export interface PrayerState { today: DayTimes; current: Prayer; since: Date; next: Prayer; nextAt: Date; progress: number }
export function prayerState(now: Date, loc: Loc, s: PrayerSettings): PrayerState {
  const key = dayKey(now, loc.tz);
  const today = timesFor(key, loc, s);
  const tl: [Prayer, Date][] = [];
  for (const k of [addDays(key, -1), key, addDays(key, 1)]) {
    const t = k === key ? today : timesFor(k, loc, s);
    for (const p of PRAYERS) if (!isNaN(+t[p])) tl.push([p, t[p]]);
  }
  tl.sort((a, b) => +a[1] - +b[1]);
  let i = tl.findIndex(([, d]) => +d > +now);
  if (i < 1) i = tl.length - 1;
  const [current, since] = tl[i - 1]; const [next, nextAt] = tl[i];
  return { today, current, since, next, nextAt, progress: Math.min(1, (+now - +since) / Math.max(1, +nextAt - +since)) };
}
export const qiblaBearing = (loc: Loc) => Qibla(new Coordinates(loc.lat, loc.lon));

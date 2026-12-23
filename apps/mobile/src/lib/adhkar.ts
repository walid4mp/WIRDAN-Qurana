import raw from '../data/adhkar.json';
import hadithRaw from '../data/hadith.json';
import { ayat, BASMALA, hasBasmala, indexOf, dayNumber } from './quran';
import type { Lang } from './i18n';
import { translation } from './quran';

export interface Dhikr { id: string; cat: string; count: number; grade: 'sahih' | 'hasan' | 'quran'; q?: [number, number, number][]; ar?: string; tr?: string; en?: string; src: string; srcEn?: string; note?: [string, string, string]; fadl?: [string, string]; audio?: string }
export const ADHKAR = raw as unknown as Dhikr[];
export const CATEGORIES = [
  ['morning', 'weather-sunset-up', 'أذكار الصباح', 'Matin', 'Morning'], ['evening', 'weather-sunset-down', 'أذكار المساء', 'Soir', 'Evening'],
  ['sleep', 'weather-night', 'أذكار النوم', 'Coucher', 'Sleep'], ['wake', 'white-balance-sunny', 'أذكار الاستيقاظ', 'Réveil', 'Waking up'],
  ['afterPrayer', 'hands-pray', 'أذكار بعد الصلاة', 'Après la prière', 'After prayer'], ['home', 'home-heart', 'دخول المنزل والخروج منه', 'Maison', 'Home'],
  ['mosque', 'mosque', 'أذكار المسجد', 'Mosquée', 'Mosque'], ['travel', 'airplane', 'أدعية السفر', 'Voyage', 'Travel'],
  ['rizq', 'sprout', 'أدعية الرزق', 'Subsistance', 'Provision'], ['healing', 'heart-pulse', 'أدعية الشفاء', 'Guérison', 'Healing'],
  ['distress', 'weather-partly-rainy', 'الهم والحزن', 'Angoisse et tristesse', 'Distress'], ['quranic', 'book-open-variant', 'أدعية قرآنية', 'Invocations du Coran', 'Quranic duas'],
  ['prophetic', 'star-crescent', 'أدعية نبوية', 'Invocations prophétiques', 'Prophetic duas'], ['ramadan', 'moon-waning-crescent', 'أدعية رمضان', 'Ramadan', 'Ramadan'],
  ['friday', 'calendar-star', 'يوم الجمعة', 'Vendredi', 'Friday'],
] as const;
export const GRADES = { sahih: ['صحيح', 'Authentique', 'Authentic'], hasan: ['حسن', 'Bon (hasan)', 'Good (hasan)'], quran: ['قرآن كريم', 'Coran', 'Quran'] } as const;
export function dhikrText(d: Dhikr) {
  if (!d.q) return d.ar ?? '';
  return d.q.map(([s, a, b]) => {
    const t = ayat().slice(indexOf(s, a), indexOf(s, b) + 1).map((x, i) => `${x} \u06dd${String(a + i).replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[+n])}`).join(' ');
    return (a === 1 && b > 1 && hasBasmala(s) && s > 90 ? `${BASMALA()}\n` : '') + t;
  }).join('\n\n');
}
export function dhikrMeaning(d: Dhikr, lang: Lang) {
  if (lang === 'ar') return '';
  if (d.q) { const t = translation(lang); return d.q.map(([s, a, b]) => t.slice(indexOf(s, a), indexOf(s, b) + 1).join(' ')).join('\n'); }
  return d.en ?? '';
}
export const byCategory = (c: string) => ADHKAR.filter((d) => d.cat === c);
const SHORT = ADHKAR.filter((d) => d.ar && d.ar.length < 160 && d.cat !== 'friday');
export const dailyDhikr = (key: string) => SHORT[(dayNumber(key) * 7) % SHORT.length];

export interface Hadith { id: string; book: 'bukhari' | 'muslim'; n: string; ar: string; en: string }
export const HADITH = hadithRaw as Hadith[];
export const dailyHadith = (key: string) => HADITH[(dayNumber(key) * 5) % HADITH.length];
export const hadithRef = (h: Hadith, lang: Lang) => (lang === 'ar' ? `${h.book === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم'} (${h.n})` : `${h.book === 'bukhari' ? 'Sahih al-Bukhari' : 'Sahih Muslim'} ${h.n}`);

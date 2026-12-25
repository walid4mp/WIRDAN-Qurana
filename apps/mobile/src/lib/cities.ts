import { getCalendars, getLocales } from 'expo-localization';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { Lang } from './i18n';
import { methodForCountry, type Loc } from './prayer';
import { defaultRiwaya, isAvailable, type Riwaya } from './riwaya';
import { useStore, type Data, type Settings } from './store';
import { fetchTimeout } from './weather';
/** Works fully offline: ar|fr|en|country|lat|lon|IANA zone */
const RAW = `مكة المكرمة|La Mecque|Makkah|SA|21.4225|39.8262|Asia/Riyadh
المدينة المنورة|Médine|Madinah|SA|24.4672|39.6111|Asia/Riyadh
الرياض|Riyad|Riyadh|SA|24.7136|46.6753|Asia/Riyadh
جدة|Djeddah|Jeddah|SA|21.5433|39.1728|Asia/Riyadh
الدمام|Dammam|Dammam|SA|26.4207|50.0888|Asia/Riyadh
القدس|Jérusalem|Jerusalem|PS|31.7683|35.2137|Asia/Jerusalem
غزة|Gaza|Gaza|PS|31.5017|34.4668|Asia/Gaza
الخليل|Hébron|Hebron|PS|31.5326|35.0998|Asia/Hebron
الجزائر|Alger|Algiers|DZ|36.7538|3.0588|Africa/Algiers
وهران|Oran|Oran|DZ|35.6971|-0.6308|Africa/Algiers
قسنطينة|Constantine|Constantine|DZ|36.365|6.6147|Africa/Algiers
عنابة|Annaba|Annaba|DZ|36.9|7.7667|Africa/Algiers
سطيف|Sétif|Setif|DZ|36.1898|5.4108|Africa/Algiers
باتنة|Batna|Batna|DZ|35.556|6.1741|Africa/Algiers
بجاية|Béjaïa|Bejaia|DZ|36.7509|5.0567|Africa/Algiers
البليدة|Blida|Blida|DZ|36.47|2.83|Africa/Algiers
تلمسان|Tlemcen|Tlemcen|DZ|34.8783|-1.315|Africa/Algiers
بسكرة|Biskra|Biskra|DZ|34.8504|5.7281|Africa/Algiers
ورقلة|Ouargla|Ouargla|DZ|31.9493|5.325|Africa/Algiers
غرداية|Ghardaïa|Ghardaia|DZ|32.4909|3.6735|Africa/Algiers
الدار البيضاء|Casablanca|Casablanca|MA|33.5731|-7.5898|Africa/Casablanca
الرباط|Rabat|Rabat|MA|34.0209|-6.8416|Africa/Casablanca
فاس|Fès|Fez|MA|34.0331|-5.0003|Africa/Casablanca
مراكش|Marrakech|Marrakesh|MA|31.6295|-7.9811|Africa/Casablanca
طنجة|Tanger|Tangier|MA|35.7595|-5.834|Africa/Casablanca
أكادير|Agadir|Agadir|MA|30.4278|-9.5981|Africa/Casablanca
وجدة|Oujda|Oujda|MA|34.6814|-1.9086|Africa/Casablanca
تونس|Tunis|Tunis|TN|36.8065|10.1815|Africa/Tunis
صفاقس|Sfax|Sfax|TN|34.7406|10.7603|Africa/Tunis
سوسة|Sousse|Sousse|TN|35.8256|10.6369|Africa/Tunis
القيروان|Kairouan|Kairouan|TN|35.6781|10.0963|Africa/Tunis
طرابلس|Tripoli|Tripoli|LY|32.8872|13.1913|Africa/Tripoli
بنغازي|Benghazi|Benghazi|LY|32.1167|20.0667|Africa/Tripoli
القاهرة|Le Caire|Cairo|EG|30.0444|31.2357|Africa/Cairo
الإسكندرية|Alexandrie|Alexandria|EG|31.2001|29.9187|Africa/Cairo
أسوان|Assouan|Aswan|EG|24.0889|32.8998|Africa/Cairo
الخرطوم|Khartoum|Khartoum|SD|15.5007|32.5599|Africa/Khartoum
نواكشوط|Nouakchott|Nouakchott|MR|18.0735|-15.9582|Africa/Nouakchott
مقديشو|Mogadiscio|Mogadishu|SO|2.0469|45.3182|Africa/Mogadishu
جيبوتي|Djibouti|Djibouti|DJ|11.5721|43.1456|Africa/Djibouti
عمّان|Amman|Amman|JO|31.9454|35.9284|Asia/Amman
دمشق|Damas|Damascus|SY|33.5138|36.2765|Asia/Damascus
حلب|Alep|Aleppo|SY|36.2021|37.1343|Asia/Damascus
بيروت|Beyrouth|Beirut|LB|33.8938|35.5018|Asia/Beirut
بغداد|Bagdad|Baghdad|IQ|33.3152|44.3661|Asia/Baghdad
البصرة|Bassorah|Basra|IQ|30.5085|47.7804|Asia/Baghdad
الموصل|Mossoul|Mosul|IQ|36.3489|43.1577|Asia/Baghdad
الكويت|Koweït|Kuwait City|KW|29.3759|47.9774|Asia/Kuwait
الدوحة|Doha|Doha|QA|25.2854|51.531|Asia/Qatar
المنامة|Manama|Manama|BH|26.2285|50.586|Asia/Bahrain
أبوظبي|Abou Dabi|Abu Dhabi|AE|24.4539|54.3773|Asia/Dubai
دبي|Dubaï|Dubai|AE|25.2048|55.2708|Asia/Dubai
الشارقة|Charjah|Sharjah|AE|25.3463|55.4209|Asia/Dubai
مسقط|Mascate|Muscat|OM|23.588|58.3829|Asia/Muscat
صنعاء|Sanaa|Sanaa|YE|15.3694|44.191|Asia/Aden
عدن|Aden|Aden|YE|12.7855|45.0187|Asia/Aden
إسطنبول|Istanbul|Istanbul|TR|41.0082|28.9784|Europe/Istanbul
أنقرة|Ankara|Ankara|TR|39.9334|32.8597|Europe/Istanbul
طهران|Téhéran|Tehran|IR|35.6892|51.389|Asia/Tehran
كابول|Kaboul|Kabul|AF|34.5553|69.2075|Asia/Kabul
كراتشي|Karachi|Karachi|PK|24.8607|67.0011|Asia/Karachi
لاهور|Lahore|Lahore|PK|31.5204|74.3587|Asia/Karachi
إسلام آباد|Islamabad|Islamabad|PK|33.6844|73.0479|Asia/Karachi
نيودلهي|New Delhi|New Delhi|IN|28.6139|77.209|Asia/Kolkata
حيدر آباد|Hyderabad|Hyderabad|IN|17.385|78.4867|Asia/Kolkata
دكا|Dacca|Dhaka|BD|23.8103|90.4125|Asia/Dhaka
جاكرتا|Jakarta|Jakarta|ID|-6.2088|106.8456|Asia/Jakarta
كوالالمبور|Kuala Lumpur|Kuala Lumpur|MY|3.139|101.6869|Asia/Kuala_Lumpur
سنغافورة|Singapour|Singapore|SG|1.3521|103.8198|Asia/Singapore
طشقند|Tachkent|Tashkent|UZ|41.2995|69.2401|Asia/Tashkent
باريس|Paris|Paris|FR|48.8566|2.3522|Europe/Paris
مرسيليا|Marseille|Marseille|FR|43.2965|5.3698|Europe/Paris
ليون|Lyon|Lyon|FR|45.764|4.8357|Europe/Paris
تولوز|Toulouse|Toulouse|FR|43.6047|1.4442|Europe/Paris
ليل|Lille|Lille|FR|50.6292|3.0573|Europe/Paris
ستراسبورغ|Strasbourg|Strasbourg|FR|48.5734|7.7521|Europe/Paris
بروكسل|Bruxelles|Brussels|BE|50.8503|4.3517|Europe/Brussels
أمستردام|Amsterdam|Amsterdam|NL|52.3676|4.9041|Europe/Amsterdam
لندن|Londres|London|GB|51.5074|-0.1278|Europe/London
برمنغهام|Birmingham|Birmingham|GB|52.4862|-1.8904|Europe/London
مدريد|Madrid|Madrid|ES|40.4168|-3.7038|Europe/Madrid
برشلونة|Barcelone|Barcelona|ES|41.3874|2.1686|Europe/Madrid
روما|Rome|Rome|IT|41.9028|12.4964|Europe/Rome
ميلانو|Milan|Milan|IT|45.4642|9.19|Europe/Rome
برلين|Berlin|Berlin|DE|52.52|13.405|Europe/Berlin
فرانكفورت|Francfort|Frankfurt|DE|50.1109|8.6821|Europe/Berlin
جنيف|Genève|Geneva|CH|46.2044|6.1432|Europe/Zurich
فيينا|Vienne|Vienna|AT|48.2082|16.3738|Europe/Vienna
ستوكهولم|Stockholm|Stockholm|SE|59.3293|18.0686|Europe/Stockholm
أوسلو|Oslo|Oslo|NO|59.9139|10.7522|Europe/Oslo
موسكو|Moscou|Moscow|RU|55.7558|37.6173|Europe/Moscow
سراييفو|Sarajevo|Sarajevo|BA|43.8563|18.4131|Europe/Sarajevo
مونتريال|Montréal|Montreal|CA|45.5017|-73.5673|America/Toronto
تورونتو|Toronto|Toronto|CA|43.6532|-79.3832|America/Toronto
نيويورك|New York|New York|US|40.7128|-74.006|America/New_York
شيكاغو|Chicago|Chicago|US|41.8781|-87.6298|America/Chicago
هيوستن|Houston|Houston|US|29.7604|-95.3698|America/Chicago
لوس أنجلوس|Los Angeles|Los Angeles|US|34.0522|-118.2437|America/Los_Angeles
ساو باولو|São Paulo|Sao Paulo|BR|-23.5505|-46.6333|America/Sao_Paulo
داكار|Dakar|Dakar|SN|14.7167|-17.4677|Africa/Dakar
باماكو|Bamako|Bamako|ML|12.6392|-8.0029|Africa/Bamako
نيامي|Niamey|Niamey|NE|13.5116|2.1254|Africa/Niamey
أبيدجان|Abidjan|Abidjan|CI|5.36|-4.0083|Africa/Abidjan
لاغوس|Lagos|Lagos|NG|6.5244|3.3792|Africa/Lagos
كانو|Kano|Kano|NG|12.0022|8.592|Africa/Lagos
أديس أبابا|Addis-Abeba|Addis Ababa|ET|9.03|38.74|Africa/Addis_Ababa
نيروبي|Nairobi|Nairobi|KE|-1.2921|36.8219|Africa/Nairobi
كيب تاون|Le Cap|Cape Town|ZA|-33.9249|18.4241|Africa/Johannesburg
سيدني|Sydney|Sydney|AU|-33.8688|151.2093|Australia/Sydney`;
export interface City { n: [string, string, string]; country: string; lat: number; lon: number; tz: string }
export const CITIES: City[] = RAW.split('\n').map((l) => { const [a, f, e, c, la, lo, tz] = l.split('|'); return { n: [a, f, e], country: c, lat: +la, lon: +lo, tz }; });
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/^ال/, '').toLowerCase().trim();
const zone = (() => { try { return getCalendars()[0]?.timeZone ?? null; } catch { return null; } })();
/** Before anyone types, cities of the phone's own country come first; its time zone tells which one that is. */
const home = CITIES.find((c) => c.tz === zone)?.country;
const NEAR = [...CITIES].sort((a, b) => +(b.country === home) - +(a.country === home));
export const searchCities = (q: string) => { const f = flat(q); return f ? CITIES.filter((c) => c.n.some((x) => flat(x).includes(f))) : NEAR; };
const IX = { ar: 0, fr: 1, en: 2 } as const;
export const cityLoc = (c: City, lang: Lang): Loc => ({ lat: c.lat, lon: c.lon, tz: c.tz, name: c.n[IX[lang]], country: c.country });
export async function searchOnline(q: string, lang: Lang): Promise<(Loc & { region: string })[]> {
  const r = await fetchTimeout(`https://geocoding-api.open-meteo.com/v1/search?count=10&format=json&language=${lang}&name=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return (j.results ?? []).filter((x: any) => x.timezone).map((x: any) => ({ lat: x.latitude, lon: x.longitude, tz: x.timezone, name: x.name, country: x.country_code, region: [x.admin1, x.country].filter(Boolean).join('، ') }));
}
/** Saves the location and, unless the user already chose one, the method customary in that country. */
export function applyLocation(l: Loc, keepMethod = false) { useStore.getState().setSettings({ location: l, ...(keepMethod ? {} : { method: methodForCountry(l.country) }) }); followCountry(); }
/** The chosen place decides; without one, the country set on the phone. Never the network address. */
export const homeCountry = (s: Settings): string | undefined => { if (s.location) return s.location.country; try { return getLocales()[0]?.regionCode ?? undefined; } catch { return undefined; } };
export const defaultRiwayaHere = (s: Settings): Riwaya => defaultRiwaya(homeCountry(s));
export const inProgress = (d: Pick<Data, 'lastRead' | 'bookmarks' | 'khatmas'>) => !!d.lastRead || d.bookmarks.length > 0 || d.khatmas.some((k) => !k.completed && k.read > 0);
/** Picks the riwaya usual in the country, until one is chosen by hand. Someone already reading gets a suggestion instead (ui/riwaya). */
export function followCountry() { const s = useStore.getState(); const want = defaultRiwayaHere(s.settings); if (s.settings.riwayaAuto && want !== s.settings.riwaya && isAvailable(want, s.settings) && !inProgress(s)) s.setRiwaya(want, false); }
export class LocationDenied extends Error {}
export async function locate(lang: Lang): Promise<Loc> {
  const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) throw new LocationDenied();
  const pos = (await Location.getLastKnownPositionAsync({ maxAge: 36e5 }).catch(() => null)) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  const lat = +pos.coords.latitude.toFixed(3), lon = +pos.coords.longitude.toFixed(3);
  const near = CITIES.map((c) => ({ c, d: (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2 })).sort((a, b) => a.d - b.d)[0];
  let name = '', country: string | undefined;
  if (Platform.OS !== 'web') { const g = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }).catch(() => []); name = g[0]?.city ?? g[0]?.subregion ?? g[0]?.region ?? ''; country = g[0]?.isoCountryCode ?? undefined; }
  if (!name && near.d < 0.25) { name = near.c.n[IX[lang]]; country = near.c.country; }
  return { lat, lon, name: name || `${lat}, ${lon}`, country, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || near.c.tz, auto: true };
}

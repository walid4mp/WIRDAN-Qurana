/** Verse-by-verse Hafs recitations hosted by EveryAyah.com: {base}/{id}/{SSS}{AAA}.mp3 */
export interface Reciter { id: string; ar: string; en: string; base?: string }
export const AUDIO_BASE = 'https://everyayah.com/data';
export const RECITERS: Reciter[] = [
  { id: 'Alafasy_128kbps', ar: 'مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy' },
  { id: 'Husary_128kbps', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary' },
  { id: 'Husary_Muallim_128kbps', ar: 'الحصري – المصحف المعلّم', en: 'Al-Husary (teaching)' },
  { id: 'Minshawy_Murattal_128kbps', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi' },
  { id: 'Abdul_Basit_Murattal_192kbps', ar: 'عبد الباسط عبد الصمد – مرتّل', en: 'Abdul Basit (Murattal)' },
  { id: 'Abdul_Basit_Mujawwad_128kbps', ar: 'عبد الباسط عبد الصمد – مجوّد', en: 'Abdul Basit (Mujawwad)' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', ar: 'عبد الرحمن السديس', en: 'Abdurrahman As-Sudais' },
  { id: 'Saood_ash-Shuraym_128kbps', ar: 'سعود الشريم', en: 'Saud Ash-Shuraim' },
  { id: 'MaherAlMuaiqly128kbps', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly' },
  { id: 'Ghamadi_40kbps', ar: 'سعد الغامدي', en: 'Saad Al-Ghamdi' },
  { id: 'Hudhaify_128kbps', ar: 'علي الحذيفي', en: 'Ali Al-Hudhaify' },
  { id: 'Muhammad_Ayyoub_128kbps', ar: 'محمد أيوب', en: 'Muhammad Ayyub' },
];
const p3 = (n: number) => String(n).padStart(3, '0');
export const ayahFile = (s: number, a: number) => `${p3(s)}${p3(a)}.mp3`;
export const ayahUrl = (r: Reciter, s: number, a: number) => `${(r.base ?? AUDIO_BASE).replace(/\/$/, '')}/${r.id}/${ayahFile(s, a)}`;

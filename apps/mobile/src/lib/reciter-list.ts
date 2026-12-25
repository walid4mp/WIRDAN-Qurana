import type { Riwaya } from './riwaya';

/**
 * Kept free of data imports so the admin panel can share it.
 * Verse-by-verse recitations hosted by EveryAyah.com: {base}/{id}/{SSS}{AAA}.mp3
 * `riwaya` was checked against the recordings themselves (docs/RIWAYAT.md), not taken from folder names.
 * `numbering` is the verse count the files follow: two of the three Warsh recitations are cut by the Hafs count.
 */
export interface Reciter { id: string; ar: string; en: string; base?: string; riwaya: Riwaya; numbering?: Riwaya }
export const AUDIO_BASE = 'https://everyayah.com/data';
const hafs = (id: string, ar: string, en: string): Reciter => ({ id, ar, en, riwaya: 'hafs' });
export const RECITERS: Reciter[] = [
  hafs('Alafasy_128kbps', 'مشاري راشد العفاسي', 'Mishary Rashid Alafasy'),
  hafs('Husary_128kbps', 'محمود خليل الحصري', 'Mahmoud Khalil Al-Husary'),
  hafs('Husary_Muallim_128kbps', 'الحصري – المصحف المعلّم', 'Al-Husary (teaching)'),
  hafs('Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي', 'Mohamed Siddiq Al-Minshawi'),
  hafs('Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد – مرتّل', 'Abdul Basit (Murattal)'),
  hafs('Abdul_Basit_Mujawwad_128kbps', 'عبد الباسط عبد الصمد – مجوّد', 'Abdul Basit (Mujawwad)'),
  hafs('Abdurrahmaan_As-Sudais_192kbps', 'عبد الرحمن السديس', 'Abdurrahman As-Sudais'),
  hafs('Saood_ash-Shuraym_128kbps', 'سعود الشريم', 'Saud Ash-Shuraim'),
  hafs('MaherAlMuaiqly128kbps', 'ماهر المعيقلي', 'Maher Al-Muaiqly'),
  hafs('Ghamadi_40kbps', 'سعد الغامدي', 'Saad Al-Ghamdi'),
  hafs('Hudhaify_128kbps', 'علي الحذيفي', 'Ali Al-Hudhaify'),
  hafs('Muhammad_Ayyoub_128kbps', 'محمد أيوب', 'Muhammad Ayyub'),
  { id: 'warsh/warsh_yassin_al_jazaery_64kbps', ar: 'ياسين الجزائري', en: 'Yassin Al-Jazaery', riwaya: 'warsh', numbering: 'hafs' },
  { id: 'warsh/warsh_ibrahim_aldosary_128kbps', ar: 'إبراهيم الدوسري', en: 'Ibrahim Al-Dosary', riwaya: 'warsh', numbering: 'hafs' },
  { id: 'warsh/warsh_Abdul_Basit_128kbps', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdus-Samad', riwaya: 'warsh', numbering: 'warsh' },
];

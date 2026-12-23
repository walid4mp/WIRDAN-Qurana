import umalqura from '@umalqura/core';
import { addDays, keyToDate, pad } from './time';

export const HIJRI_MONTHS = [['المحرّم', 'Mouharram', 'Muharram'], ['صفر', 'Safar', 'Safar'], ['ربيع الأول', 'Rabi al-awwal', 'Rabi al-Awwal'], ['ربيع الآخر', 'Rabi ath-thani', 'Rabi al-Thani'], ['جمادى الأولى', 'Joumada al-oula', 'Jumada al-Ula'], ['جمادى الآخرة', 'Joumada ath-thania', 'Jumada al-Akhirah'], ['رجب', 'Rajab', 'Rajab'], ['شعبان', 'Chaabane', "Sha'ban"], ['رمضان', 'Ramadan', 'Ramadan'], ['شوّال', 'Chawwal', 'Shawwal'], ['ذو القعدة', 'Dhou al-qi‘da', "Dhu al-Qi'dah"], ['ذو الحجة', 'Dhou al-hijja', 'Dhu al-Hijjah']] as const;

export interface Hijri { y: number; m: number; d: number; length: number }
/** Umm al-Qura civil date; `adj` is the user's local moon-sighting correction in days. */
export function hijri(key: string, adj = 0): Hijri {
  const u = umalqura(keyToDate(addDays(key, adj)));
  return { y: u.hy, m: u.hm, d: u.hd, length: u.daysInMonth };
}
export function hijriToKey(y: number, m: number, d: number, adj = 0) {
  const g = umalqura(y, m, d, 12).date;
  return addDays(`${g.getFullYear()}-${pad(g.getMonth() + 1)}-${pad(g.getDate())}`, -adj);
}
export interface RamadanInfo { active: boolean; day: number; length: number; year: number; startKey: string; daysUntil: number; lastTen: boolean; eid: boolean }
export function ramadanInfo(key: string, adj = 0): RamadanInfo {
  const h = hijri(key, adj);
  const active = h.m === 9;
  const year = h.m > 9 ? h.y + 1 : h.y;
  const startKey = hijriToKey(year, 9, 1, adj);
  const length = umalqura.$.getDaysInMonth(year, 9);
  const { y, m, d } = { y: +key.slice(0, 4), m: +key.slice(5, 7), d: +key.slice(8) };
  const s = startKey.split('-').map(Number);
  const daysUntil = active ? 0 : Math.round((Date.UTC(s[0], s[1] - 1, s[2]) - Date.UTC(y, m - 1, d)) / 864e5);
  return { active, day: active ? h.d : 0, length, year, startKey, daysUntil, lastTen: active && h.d >= 21, eid: h.m === 10 && h.d === 1 };
}

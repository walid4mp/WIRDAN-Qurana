/** Time-zone aware helpers. All day keys are `YYYY-MM-DD` in the zone they were made for. */
export const pad = (n: number) => String(n).padStart(2, '0');
const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string | undefined) {
  const k = tz ?? '';
  let f = cache.get(k);
  if (!f) {
    const o: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' };
    try { f = new Intl.DateTimeFormat('en-US', { ...o, timeZone: tz }); } catch { f = new Intl.DateTimeFormat('en-US', o); }
    cache.set(k, f);
  }
  return f;
}
export interface Zoned { y: number; m: number; d: number; h: number; mi: number; s: number }
export function zoned(date: Date, tz?: string): Zoned {
  const p: Record<string, number> = {};
  for (const x of fmt(tz).formatToParts(date)) if (x.type !== 'literal') p[x.type] = parseInt(x.value, 10);
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, mi: p.minute, s: p.second };
}
export const dayKey = (date: Date, tz?: string) => { const z = zoned(date, tz); return `${z.y}-${pad(z.m)}-${pad(z.d)}`; };
export const parseKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return { y, m, d }; };
/** Noon local date for a key; safe against DST because it is far from midnight. */
export const keyToDate = (k: string) => { const { y, m, d } = parseKey(k); return new Date(y, m - 1, d, 12); };
export function addDays(k: string, n: number) {
  const { y, m, d } = parseKey(k); const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
export const diffDays = (a: string, b: string) => {
  const x = parseKey(a), y = parseKey(b);
  return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 864e5);
};
/** 0 = Sunday */
export const weekday = (k: string) => { const { y, m, d } = parseKey(k); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
export function clock(date: Date | null | undefined, tz: string | undefined, h12: boolean, am = 'AM', pm = 'PM') {
  if (!date || isNaN(+date)) return '--:--';
  const z = zoned(date, tz);
  return h12 ? `${z.h % 12 || 12}:${pad(z.mi)} ${z.h < 12 ? am : pm}` : `${pad(z.h)}:${pad(z.mi)}`;
}
export function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}
export const WEEKDAYS = [['الأحد', 'Dimanche', 'Sunday'], ['الاثنين', 'Lundi', 'Monday'], ['الثلاثاء', 'Mardi', 'Tuesday'], ['الأربعاء', 'Mercredi', 'Wednesday'], ['الخميس', 'Jeudi', 'Thursday'], ['الجمعة', 'Vendredi', 'Friday'], ['السبت', 'Samedi', 'Saturday']] as const;
export const MONTHS = [['يناير', 'janvier', 'January'], ['فبراير', 'février', 'February'], ['مارس', 'mars', 'March'], ['أبريل', 'avril', 'April'], ['مايو', 'mai', 'May'], ['يونيو', 'juin', 'June'], ['يوليو', 'juillet', 'July'], ['أغسطس', 'août', 'August'], ['سبتمبر', 'septembre', 'September'], ['أكتوبر', 'octobre', 'October'], ['نوفمبر', 'novembre', 'November'], ['ديسمبر', 'décembre', 'December']] as const;

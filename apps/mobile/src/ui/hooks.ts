import { useEffect, useMemo, useState } from 'react';
import { hijri, HIJRI_MONTHS, ramadanInfo } from '../lib/hijri';
import { useI18n } from '../lib/i18n';
import { mushafOf } from '../lib/mushaf';
import { activeRiwaya } from '../lib/riwaya';
import { recitersNow } from '../lib/player';
import { useRemote } from '../lib/remote';
import { prayerState } from '../lib/prayer';
import { useStore } from '../lib/store';
import { clock, dayKey, MONTHS, parseKey, weekday, WEEKDAYS } from '../lib/time';

export const useRiwaya = () => useStore((s) => activeRiwaya(s.settings));
/** The mushaf in use. Every verse shown, numbered or played comes from this one object. */
export const useMushaf = () => mushafOf(useRiwaya());
/** Reciters of the riwaya in use, kept current while the lists or the choice change. */
export const useReciters = () => { useRiwaya(); useRemote((s) => s.reciters); useStore((s) => s.settings.reciter); useStore((s) => s.settings.reciterWarsh); return recitersNow(); };
export function useNow(ms = 1000) { const [n, set] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => set(new Date()), ms); return () => clearInterval(t); }, [ms]); return n; }
export function useDay() { const tz = useStore((s) => s.settings.location?.tz); const now = useNow(20000); return dayKey(now, tz); }
export function usePrayer(now: Date) {
  const s = useStore((x) => x.settings); const minute = Math.floor(+now / 1000);
  return useMemo(() => (s.location ? prayerState(new Date(minute * 1000), s.location, s) : null), [minute, s]);
}
export function useFmt() {
  const { L, P, N, lang } = useI18n(); const h12 = useStore((s) => s.settings.h12); const tz = useStore((s) => s.settings.location?.tz); const adj = useStore((s) => s.settings.hijriAdj);
  return useMemo(() => ({
    time: (d: Date | null | undefined, z = tz) => N(clock(d, z, h12, L('ص', 'AM', 'AM'), L('م', 'PM', 'PM'))),
    greg: (k: string, year = true) => { const { y, m, d } = parseKey(k); return N(lang === 'en' ? `${d} ${P(MONTHS[m - 1])}${year ? ` ${y}` : ''}` : `${d} ${P(MONTHS[m - 1])}${year ? ` ${y}` : ''}`); },
    hijri: (k: string, year = true) => { const h = hijri(k, adj); return N(`${h.d} ${P(HIJRI_MONTHS[h.m - 1])}${year ? ` ${h.y}${lang === 'ar' ? 'هـ' : lang === 'fr' ? ' H' : ' AH'}` : ''}`); },
    day: (k: string) => P(WEEKDAYS[weekday(k)]),
  }), [L, P, N, lang, h12, tz, adj]);
}
export const useRamadan = () => { const k = useDay(); const adj = useStore((s) => s.settings.hijriAdj); return useMemo(() => ramadanInfo(k, adj), [k, adj]); };

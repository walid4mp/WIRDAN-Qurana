import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { hijri, hijriToKey, HIJRI_MONTHS } from '../lib/hijri';
import { useI18n } from '../lib/i18n';
import { PRAYER_NAMES, PRAYERS, timesFor } from '../lib/prayer';
import { useStore } from '../lib/store';
import { addDays, MONTHS, pad, parseKey } from '../lib/time';
import { NoLocation } from '../ui/content';
import { useDay, useFmt } from '../ui/hooks';
import { Chips, IconBtn, Screen, st, T } from '../ui/kit';
import { TimesTable } from '../ui/table';
export default function Timetable() {
  const { L, P, N, rtl } = useI18n(); const s = useStore((x) => x.settings); const day = useDay(); const [mode, setMode] = useState<'week' | 'month' | 'hijri'>('week'); const [off, setOff] = useState(0); const { y, m } = parseKey(day);
  const { keys, title } = useMemo(() => {
    if (mode === 'week') return { keys: Array.from({ length: 7 }, (_, i) => addDays(day, off * 7 + i)), title: L('سبعة أيام', 'Sept jours', 'Seven days') };
    if (mode === 'month') { const t = new Date(Date.UTC(y, m - 1 + off, 1)); const yy = t.getUTCFullYear(), mm = t.getUTCMonth() + 1; const n = new Date(Date.UTC(yy, mm, 0)).getUTCDate(); return { keys: Array.from({ length: n }, (_, i) => `${yy}-${pad(mm)}-${pad(i + 1)}`), title: N(`${P(MONTHS[mm - 1])} ${yy}`) }; }
    const h = hijri(day, s.hijriAdj); const x = h.y * 12 + h.m - 1 + off; const hy = Math.floor(x / 12), hm = (x % 12) + 1; const start = hijriToKey(hy, hm, 1, s.hijriAdj); return { keys: Array.from({ length: hijri(start, s.hijriAdj).length }, (_, i) => addDays(start, i)), title: N(`${P(HIJRI_MONTHS[hm - 1])} ${hy}`) };
  }, [mode, off, day, y, m, s.hijriAdj, L, P, N]);
  return <Screen title={L('جدول المواقيت', 'Tableau des horaires', 'Timetable')}>{s.location ? <><Chips value={mode} onChange={(k) => { setMode(k); setOff(0); }} items={[{ k: 'week', t: L('أسبوع', 'Semaine', 'Week') }, { k: 'month', t: L('شهر ميلادي', 'Mois grégorien', 'Gregorian month') }, { k: 'hijri', t: L('شهر هجري', 'Mois hégirien', 'Hijri month') }]} />
    <View style={st.between}><IconBtn n={rtl ? 'chevron-right' : 'chevron-left'} label={L('السابق', 'Précédent', 'Previous')} onPress={() => setOff(off - 1)} /><T v="h2" center>{title}</T><IconBtn n={rtl ? 'chevron-left' : 'chevron-right'} label={L('التالي', 'Suivant', 'Next')} onPress={() => setOff(off + 1)} /></View><TimesTable keys={keys} cols={PRAYERS.map((p) => ({ k: p, n: P(PRAYER_NAMES[p]) }))} hijriFirst={mode === 'hijri'} /></> : <NoLocation />}</Screen>;
}

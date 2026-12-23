import { useState } from 'react';
import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { pad } from '../lib/time';
import { Btn, IconBtn, Press, Sheet, T } from './kit';
import { useTheme } from './theme';
export function useTimeLabel() { const { N, L } = useI18n(); const h12 = useStore((s) => s.settings.h12); return (v: string) => { const [h, m] = v.split(':').map(Number); return N(h12 ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? L('ص', 'AM', 'AM') : L('م', 'PM', 'PM')}` : v); }; }
export function TimeField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [open, setOpen] = useState(false); const [h, m] = value.split(':').map(Number); const { L, N } = useI18n(); const t = useTheme(); const show = useTimeLabel();
  const set = (hh: number, mm: number) => onChange(`${pad((hh + 24) % 24)}:${pad((mm + 60) % 60)}`);
  const col = (n: string, v: number, f: (d: number) => void, step: number) => <View style={{ alignItems: 'center' }}><IconBtn n="chevron-up" s={30} label={`${n} +`} onPress={() => f(step)} /><T v="title" center style={{ minWidth: 70, fontSize: 38, lineHeight: 56 }}>{N(pad(v))}</T><IconBtn n="chevron-down" s={30} label={`${n} −`} onPress={() => f(-step)} /><T v="small" c="soft">{n}</T></View>;
  return <><Press label={`${label}: ${show(value)}`} onPress={() => setOpen(true)} style={{ backgroundColor: t.tint, borderRadius: 10, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' }}><T v="num" c="primary">{show(value)}</T></Press>
    <Sheet open={open} onClose={() => setOpen(false)} title={label}><View {...({ dir: 'ltr' } as object)} style={{ flexDirection: 'row', direction: 'ltr', justifyContent: 'center', gap: 12, alignItems: 'center' }}>{col(L('الساعة', 'Heure', 'Hour'), h, (d) => set(h + d, m), 1)}{col(L('الدقيقة', 'Minute', 'Minute'), m, (d) => set(h, m + d), 5)}{col(L('دقيقة بدقيقة', 'À la minute', 'By one minute'), m, (d) => set(h, m + d), 1)}</View><Btn title={L('تم', 'Terminé', 'Done')} onPress={() => setOpen(false)} /></Sheet></>;
}

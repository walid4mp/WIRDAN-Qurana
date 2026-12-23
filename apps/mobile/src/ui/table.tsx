import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { hijri } from '../lib/hijri';
import { useI18n } from '../lib/i18n';
import { timesFor, type DayTimes } from '../lib/prayer';
import { useStore } from '../lib/store';
import { WEEKDAYS, weekday } from '../lib/time';
import { useDay, useFmt } from './hooks';
import { T } from './kit';
import { useTheme } from './theme';
export function TimesTable({ keys, cols, hijriFirst }: { keys: string[]; cols: { k: keyof Omit<DayTimes, 'key'>; n: string }[]; hijriFirst?: boolean }) {
  const s = useStore((x) => x.settings); const t = useTheme(); const f = useFmt(); const today = useDay(); const { N, P, L } = useI18n();
  const rows = useMemo(() => (s.location ? keys.map((k) => timesFor(k, s.location!, s)) : []), [keys, s]);
  return <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}><View style={{ flex: 1, minWidth: 92 + cols.length * 66, borderWidth: 1, borderColor: t.line, borderRadius: 12, overflow: 'hidden', backgroundColor: t.surface }}>
    <View style={{ flexDirection: 'row', backgroundColor: '#0A3B2E', paddingVertical: 8 }}><T v="smallM" c="#FAF6EC" style={{ width: 92, paddingStart: 10 }}>{L('اليوم', 'Jour', 'Day')}</T>{cols.map((c) => <T key={c.k} v="smallM" c="#FAF6EC" center numberOfLines={1} style={{ flex: 1 }}>{c.n.split(' ')[0]}</T>)}</View>
    {rows.map((r, i) => { const h = hijri(r.key, s.hijriAdj); const g = `${+r.key.slice(8)}/${+r.key.slice(5, 7)}`; const on = r.key === today; return <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderColor: t.line, backgroundColor: on ? t.goldTint : undefined }}><View style={{ width: 92, paddingStart: 10 }}><T v="smallM">{`${N(hijriFirst ? h.d : g)} ${P(WEEKDAYS[weekday(r.key)])}`}</T><T v="small" c="soft" style={{ fontSize: 11, lineHeight: 16 }}>{N(hijriFirst ? g : `${h.d}/${h.m}`)}</T></View>{cols.map((c) => <T key={c.k} v="small" center style={{ flex: 1, fontVariant: ['tabular-nums'] }}>{f.time(r[c.k])}</T>)}</View>; })}
  </View></ScrollView>;
}

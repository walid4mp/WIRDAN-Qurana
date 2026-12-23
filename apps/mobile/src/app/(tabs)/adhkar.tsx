import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ADHKAR, byCategory, CATEGORIES, dhikrMeaning, dhikrText } from '../../lib/adhkar';
import { useI18n } from '../../lib/i18n';
import { normalize } from '../../lib/quran';
import { streak, useStore } from '../../lib/store';
import { addDays } from '../../lib/time';
import { DhikrCard } from '../../ui/dhikr';
import { useDay } from '../../ui/hooks';
import { Bar, Chips, Empty, Group, Icon, Press, Screen, SearchBox, st, T } from '../../ui/kit';
import { Stat } from '../../ui/content';
import { useTheme } from '../../ui/theme';

export default function Adhkar() {
  const { L, P, N, lang } = useI18n(); const r = useRouter(); const t = useTheme(); const key = useDay(); const { adhkar, adhkarFav, goals } = useStore(); const [q, setQ] = useState(''); const [tab, setTab] = useState<'all' | 'fav' | 'stats'>('all'); const today = adhkar[key] ?? {};
  const isDone = (day: Record<string, number>, id: string) => { const d = ADHKAR.find((x) => x.id === id); return !!d && (day[id] ?? 0) >= d.count; };
  const count = (k: string) => Object.keys(adhkar[k] ?? {}).filter((id) => isDone(adhkar[k], id)).length;
  const found = useMemo(() => { const n = normalize(q); return n ? ADHKAR.filter((d) => normalize(dhikrText(d)).includes(n) || normalize(dhikrMeaning(d, lang)).includes(n)) : []; }, [q, lang]);
  const week = Array.from({ length: 7 }, (_, i) => addDays(key, i - 6)); const max = Math.max(goals.adhkar, ...week.map(count)); const log = Object.fromEntries(Object.keys(adhkar).map((k) => [k, count(k)]));
  return <Screen back={false} title={L('الأذكار والأدعية', 'Adhkar et invocations', 'Adhkar & duas')} header={<View style={{ gap: 12 }}><SearchBox value={q} onChange={setQ} placeholder={L('ابحث عن ذكر أو دعاء', 'Rechercher une invocation', 'Search for a dua')} />{!q ? <Chips value={tab} onChange={setTab} items={[{ k: 'all', t: L('الأقسام', 'Catégories', 'Categories') }, { k: 'fav', t: `${L('المفضلة', 'Favoris', 'Favourites')} ${N(adhkarFav.length)}` }, { k: 'stats', t: L('إحصاءاتي', 'Statistiques', 'My stats') }]} /> : null}</View>} gap={14}>
    {q ? (found.length ? found.slice(0, 40).map((d) => <DhikrCard key={d.id} d={d} />) : <Empty icon="text-search" title={L('لا نتائج', 'Aucun résultat', 'No results')} />)
      : tab === 'all' ? <Group>{CATEGORIES.map((c, i) => { const l = byCategory(c[0]); const done = l.filter((d) => isDone(today, d.id)).length; return <Press key={c[0]} role="link" label={P(c.slice(2))} onPress={() => r.push(`/adhkar/${c[0]}`)} style={[st.row, { borderBottomWidth: i === CATEGORIES.length - 1 ? 0 : 1, borderColor: t.line, minHeight: 66 }]}><Icon n={c[1]} s={26} c="primary" /><View style={{ flex: 1, gap: 4 }}><T v="h3">{P(c.slice(2))}</T>{done ? <Bar v={done / l.length} h={4} /> : null}</View><T v="num" c={done === l.length ? 'primary' : 'soft'}>{N(done ? `${done}/${l.length}` : l.length)}</T></Press>; })}</Group>
        : tab === 'fav' ? (adhkarFav.length ? adhkarFav.map((id) => ADHKAR.find((d) => d.id === id)).filter((d) => !!d).map((d) => <DhikrCard key={d.id} d={d} />) : <Empty icon="heart-outline" title={L('لا توجد أذكار مفضلة', 'Aucun favori', 'No favourites yet')} sub={L('المس القلب بجانب أي ذكر ليظهر هنا.', 'Touchez le cœur d’un dhikr pour le retrouver ici.', 'Tap the heart on any dhikr to keep it here.')} />)
          : <View style={{ gap: 26 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}><Stat icon="check-circle-outline" v={N(count(key))} l={L('أذكار اليوم', 'Aujourd’hui', 'Today')} /><Stat icon="counter" v={N(Object.values(today).reduce((a, b) => a + b, 0))} l={L('تكرارات اليوم', 'Répétitions', 'Repetitions today')} /><Stat icon="fire" v={N(streak(log, key))} l={L('أيام متتالية', 'Jours de suite', 'Day streak')} /></View>
            <View style={{ gap: 10 }}><T v="h2">{L('آخر سبعة أيام', '7 derniers jours', 'Last seven days')}</T>{week.map((k) => <View key={k} style={st.line}><T v="smallM" c="soft" style={{ width: 48 }}>{N(k.slice(8) + '/' + k.slice(5, 7))}</T><View style={{ flex: 1 }}><Bar v={max ? count(k) / max : 0} h={14} c={t.primary} /></View><T v="num" style={{ minWidth: 28 }}>{N(count(k))}</T></View>)}</View></View>}
  </Screen>;
}

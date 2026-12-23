import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { byCategory, CATEGORIES } from '../../lib/adhkar';
import { useI18n } from '../../lib/i18n';
import { useStore } from '../../lib/store';
import { DhikrCard } from '../../ui/dhikr';
import { useDay } from '../../ui/hooks';
import { Bar, Btn, confirm, Empty, IconBtn, Screen, st, T } from '../../ui/kit';
export default function Category() {
  const { cat } = useLocalSearchParams<{ cat: string }>(); const { L, P, N } = useI18n(); const r = useRouter(); const key = useDay(); const today = useStore((s) => s.adhkar[key]) ?? {}; const c = CATEGORIES.find((x) => x[0] === cat);
  if (!c) return <Screen title={L('الأذكار', 'Adhkar', 'Adhkar')}><Empty icon="help" title={L('هذا القسم غير موجود', 'Catégorie introuvable', 'Category not found')} action={<Btn title={L('كل الأذكار', 'Tous les adhkar', 'All adhkar')} onPress={() => r.replace('/adhkar')} />} /></Screen>;
  const list = byCategory(c[0]); const done = list.filter((d) => (today[d.id] ?? 0) >= d.count).length; const all = done === list.length;
  return <Screen title={P(c.slice(2))} gap={14} right={<IconBtn n="restart" label={L('بدء من جديد', 'Recommencer', 'Start over')} onPress={() => confirm(L('بدء القسم من جديد؟', 'Recommencer ?', 'Start this section over?'), L('سيُصفّر عدّ اليوم لهذا القسم.', 'Les compteurs du jour seront remis à zéro.', 'Today’s counters for this section will be cleared.'), L('بدء من جديد', 'Recommencer', 'Start over'), () => list.forEach((d) => useStore.getState().resetDhikr(d.id)), false)} />}
    header={<View style={{ gap: 6 }}><View style={st.between}><T v="smallM" c="soft">{all ? L('أتممت هذا القسم، تقبّل الله', 'Section terminée, qu’Allah accepte', 'Section complete. May Allah accept') : L('المس الدائرة بعد كل مرة', 'Touchez le cercle à chaque récitation', 'Tap the circle after each recitation')}</T><T v="num">{N(`${done}/${list.length}`)}</T></View><Bar v={done / list.length} /></View>}>{list.map((d) => <DhikrCard key={d.id} d={d} />)}</Screen>;
}

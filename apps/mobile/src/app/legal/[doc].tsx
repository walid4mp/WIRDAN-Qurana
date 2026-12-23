import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import legal from '../../data/legal.json';
import { useI18n } from '../../lib/i18n';
import { Empty, Screen, T } from '../../ui/kit';
type Doc = { title: string[]; updated?: string; sections: { h: string[]; p: string[] }[] };
export default function Legal() { const { doc } = useLocalSearchParams<{ doc: string }>(); const { L, P, N } = useI18n(); const d = (legal as unknown as Record<string, Doc>)[doc]; 
  if (!d) return <Screen title={L('غير موجود', 'Introuvable', 'Not found')}><Empty icon="file-question-outline" title={L('لا توجد هذه الصفحة', 'Page introuvable', 'This page does not exist')} /></Screen>;
  return <Screen title={P(d.title)}>{d.updated ? <T c="soft">{N(`${L('آخر تحديث', 'Dernière mise à jour', 'Last updated')}: ${d.updated}`)}</T> : null}{d.sections.map((s) => <View key={s.h[2]} style={{ gap: 6 }}><T v="h2" accessibilityRole="header">{P(s.h)}</T><T selectable style={{ lineHeight: 28 }}>{N(P(s.p))}</T></View>)}</Screen>; }

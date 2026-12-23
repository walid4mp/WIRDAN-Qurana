import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import legal from '../../data/legal.json';
import { useI18n } from '../../lib/i18n';
import { Empty, Screen, T } from '../../ui/kit';
type Doc = { title: string[]; sections: { h: string[]; p: string[] }[] };
export default function Legal() { const { doc } = useLocalSearchParams<{ doc: string }>(); const { L, P, N } = useI18n(); const d = (legal as unknown as Record<string, Doc>)[doc]; const mail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL;
  if (!d) return <Screen title={L('غير موجود', 'Introuvable', 'Not found')}><Empty icon="file-question-outline" title={L('لا توجد هذه الصفحة', 'Page introuvable', 'This page does not exist')} /></Screen>;
  return <Screen title={P(d.title)}>{d.sections.map((s) => <View key={s.h[2]} style={{ gap: 6 }}><T v="h2" accessibilityRole="header">{P(s.h)}</T><T selectable style={{ lineHeight: 28 }}>{N(P(s.p))}</T></View>)}{mail ? <T selectable c="soft">{L('للتواصل', 'Contact', 'Contact')}: {mail}</T> : null}</Screen>; }

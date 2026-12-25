import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Platform, Share, View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { quote, shareVerses } from '../lib/mushaf';
import { translation } from '../lib/quran';
import { useStore } from '../lib/store';
import { useRemote } from '../lib/remote';
import { useDay, useMushaf, useNow, usePrayer } from './hooks';
import { Ar, Btn, Icon, IconBtn, Press, st, T, toast } from './kit';
import { useTheme } from './theme';

export async function shareMessage(message: string, copied: string) {
  try { if (Platform.OS === 'web' && !(navigator as { share?: unknown }).share) { await Clipboard.setStringAsync(message); toast(copied); } else await Share.share({ message }); } catch { /* the user closed the share sheet */ }
}
export function useShare() { const { L } = useI18n(); return { share: (m: string) => shareMessage(m, L('نُسخ النص للمشاركة', 'Texte copié pour partage', 'Text copied to share')), copy: async (m: string) => { await Clipboard.setStringAsync(m); toast(L('تم النسخ', 'Copié', 'Copied')); } }; }
export function AyahBlock({ i, title }: { i: number; title: string }) {
  const { L, lang } = useI18n(); const r = useRouter(); const tr = useStore((s) => s.settings.translation); const { share } = useShare(); const m = useMushaf(); const v = quote(m, i, lang); const x = m.ref(v.first); const t = useTheme();
  return <View style={{ gap: 6 }}><View style={st.between}><T v="h2" accessibilityRole="header">{title}</T><View style={{ flexDirection: 'row' }}><IconBtn n="image-outline" s={21} c="soft" label={L('تصميم بطاقة', 'Créer une carte', 'Make a card')} onPress={() => r.push({ pathname: '/card', params: { a: i } })} /><IconBtn n="share-variant-outline" s={21} c="soft" label={L('مشاركة الآية', 'Partager le verset', 'Share verse')} onPress={() => share(shareVerses(m, m.fromHafs(i), lang, tr))} /></View></View>
    <Press label={v.label} role="link" onPress={() => r.push({ pathname: '/reader/[n]', params: { n: x.s, a: x.a } })} style={{ borderStartWidth: 3, borderColor: t.gold, paddingStart: 16, paddingEnd: 4 }}><Ar quran={m.id} size={23}>{v.text}</Ar>{lang !== 'ar' ? <T c="soft">{translation(tr)[i]}</T> : null}<T v="smallM" c="goldInk" style={{ marginTop: 4 }}>{v.label}</T></Press></View>;
}
export function NoLocation() { const { L } = useI18n(); const r = useRouter(); return <Btn icon="map-marker-plus" title={L('اختر مدينتك لعرض المواقيت', 'Choisissez votre ville pour voir les horaires', 'Choose your city to see prayer times')} onPress={() => r.push('/location')} />; }
export const useCurrentPrayer = () => { const now = useNow(1000); return { now, p: usePrayer(now), key: useDay() }; };
/** Unread announcements from the administrators. */
export function InboxButton({ c }: { c?: string }) { const { L } = useI18n(); const r = useRouter(); const read = useStore((s) => s.readInbox); const n = useRemote((s) => s.announcements).filter((a) => !read.includes(a.id)).length; const t = useTheme(); return <View><IconBtn n="bell-outline" c={c} label={L('الإشعارات', 'Notifications', 'Notifications')} onPress={() => r.push('/inbox')} />{n ? <View pointerEvents="none" style={{ position: 'absolute', top: 9, end: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: t.gold }} /> : null}</View>; }
export const Stat = ({ icon, v, l }: { icon: string; v: string; l: string }) => <View style={{ flex: 1, minWidth: 78, alignItems: 'center', gap: 2 }}><Icon n={icon} c="goldInk" /><T v="h1" center>{v}</T><T v="small" c="soft" center>{l}</T></View>;

import { useEffect } from 'react';
import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { useRemote } from '../lib/remote';
import { useStore } from '../lib/store';
import { useFmt } from '../ui/hooks';
import { Empty, Screen, T } from '../ui/kit';
import { useTheme } from '../ui/theme';
export default function Inbox() { const { L, P } = useI18n(); const t = useTheme(); const f = useFmt(); const a = useRemote((s) => s.announcements); useEffect(() => { const s = useStore.getState(); const ids = a.map((x) => x.id).filter((i) => !s.readInbox.includes(i)); if (ids.length) s.set({ readInbox: [...ids, ...s.readInbox].slice(0, 200) }); }, [a]);
  return <Screen title={L('الإشعارات', 'Notifications', 'Notifications')} gap={0}>{a.length ? a.map((x) => <View key={x.id} style={{ paddingVertical: 16, gap: 4, borderBottomWidth: 1, borderColor: t.line }}><T v="h3">{P(x.title)}</T><T>{P(x.body)}</T><T v="small" c="soft">{f.greg(x.at.slice(0, 10))}</T></View>) : <Empty icon="bell-sleep-outline" title={L('لا رسائل جديدة', 'Aucun message', 'Nothing new')} sub={L('تظهر هنا رسائل فريق التطبيق.', 'Les messages de l’équipe apparaissent ici.', 'Messages from the app team appear here.')} />}</Screen>; }

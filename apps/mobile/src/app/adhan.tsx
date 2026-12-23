import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ADHANS } from '../lib/adhans';
import { cachedFile } from '../lib/downloads';
import { useI18n } from '../lib/i18n';
import { playClip, stop, usePlayer } from '../lib/player';
import { PRAYER_NAMES, type Salah } from '../lib/prayer';
import { useStore } from '../lib/store';
import { Sky, SKY } from '../ui/art';
import { NoLocation, useCurrentPrayer } from '../ui/content';
import { useFmt } from '../ui/hooks';
import { Btn, Chips, Group, IconBtn, Note, Screen, st, SwitchRow, T, toast } from '../ui/kit';
export default function Adhan() {
  const { auto } = useLocalSearchParams<{ auto?: string }>(); const { L, P } = useI18n(); const r = useRouter(); const s = useStore(); const f = useFmt(); const ins = useSafeAreaInsets(); const { p, key, now } = useCurrentPrayer(); const clip = usePlayer((x) => x.clip); const err = usePlayer((x) => x.error); const a = ADHANS.find((x) => x.id === s.settings.adhan) ?? ADHANS[0];
  const start = () => playClip(cachedFile(a.url, a.id)); const close = () => { stop(); if (r.canGoBack()) r.back(); else r.replace('/'); };
  useEffect(() => { if (auto === '1' && useStore.getState().settings.adhanAuto) start(); return () => { if (usePlayer.getState().clip) stop(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  if (!p) return <Screen title={L('الأذان', 'Adhan', 'Adhan')}><NoLocation /></Screen>;
  const cur = p.current; const sky = SKY[cur]; const sal = cur === 'sunrise' ? null : (cur as Salah); const done = !!sal && !!s.prayerLog[key]?.[sal];
  return <ScrollView contentContainerStyle={{ flexGrow: 1 }}><Sky p={cur} progress={p.progress}><View style={[st.column, { paddingTop: ins.top + 6, alignItems: 'center', gap: 4, minHeight: 300 }]}><View style={{ alignSelf: 'flex-end' }}><IconBtn n="close" c={sky.ink} label={L('إغلاق', 'Fermer', 'Close')} onPress={close} /></View><T v="h2" c={sky.soft} center>{sal ? (+now - +p.since < 18e5 ? L('حان وقت صلاة', 'C’est l’heure de la prière', 'It is time to pray') : L('وقت صلاة', 'Prière en cours', 'Current prayer')) : L('وقت', 'Heure du', 'Time of')}</T><T v="title" c={sky.ink} center style={{ fontSize: 48, lineHeight: 74 }}>{P(PRAYER_NAMES[cur])}</T><T v="h2" c={sky.ink} center>{f.time(p.since)}</T><T c={sky.soft} center>{s.settings.location?.name}</T></View></Sky>
    <View style={[st.column, { paddingVertical: 24, gap: 18 }]}><Btn icon={clip && !err ? 'stop' : 'volume-high'} title={clip && !err ? L('إيقاف الأذان', 'Arrêter l’adhan', 'Stop the adhan') : L('استمع إلى الأذان', 'Écouter l’adhan', 'Play the adhan')} onPress={() => (clip && !err ? stop() : start())} />{err ? <Note icon="wifi-off">{L('تعذّر تشغيل الأذان. يحتاج أول تشغيل إلى الإنترنت ثم يُحفظ على جهازك.', 'Lecture impossible. La première écoute nécessite Internet, puis l’adhan reste sur l’appareil.', 'Could not play. The first play needs internet; it is then kept on your device.')}</Note> : null}
      {sal ? <Btn kind="soft" icon={done ? 'check' : 'hands-pray'} title={done ? L('سُجّلت الصلاة', 'Prière notée', 'Prayer logged') : L('صلّيت', 'J’ai prié', 'I have prayed')} onPress={() => { if (!done) { s.togglePrayer(key, sal); toast(L('تقبّل الله', 'Qu’Allah accepte', 'May Allah accept')); } }} /> : null}<Btn kind="line" icon="hands-pray" title={L('أذكار بعد الصلاة', 'Adhkar après la prière', 'Adhkar after prayer')} onPress={() => { stop(); r.replace('/adhkar/afterPrayer'); }} />
      <T v="h3">{L('صوت الأذان', 'Voix de l’adhan', 'Adhan recording')}</T><Chips wrap value={a.id} onChange={(adhan) => { stop(); s.setSettings({ adhan }); }} items={ADHANS.map((x) => ({ k: x.id, t: P(x.n) }))} /><Group><SwitchRow last title={L('تشغيل الأذان عند فتح تنبيه الصلاة', 'Lancer l’adhan en ouvrant l’alerte', 'Play the adhan when opening a prayer alert')} on={s.settings.adhanAuto} onChange={(adhanAuto) => s.setSettings({ adhanAuto })} /></Group></View></ScrollView>;
}

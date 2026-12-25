import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../lib/i18n';
import { chooseReciter, currentAyah, currentReciter, next, prev, setRate, setRepeat, stop, toggle, usePlayer } from '../lib/player';
import { riwayaName } from '../lib/riwaya';
import { useStore } from '../lib/store';
import { Chips, IconBtn, Press, Row, Sheet, st, T, Group, SwitchRow } from './kit';
import { useMushaf, useReciters } from './hooks';
import { NoRecitation } from './riwaya';
import { useTheme } from './theme';

const TABS = ['/', '/quran', '/adhkar', '/prayer', '/more'];
export function MiniPlayer() {
  const s = usePlayer(); const t = useTheme(); const { L, lang, N } = useI18n(); const ins = useSafeAreaInsets(); const path = usePathname(); const r = useRouter(); const [open, setOpen] = useState(false);
  useReciters(); const m = useMushaf(); const i = currentAyah(s); const rec = currentReciter(); if (i === undefined || !rec || i >= m.count || path === '/adhan') return null;
  const tabs = TABS.includes(path);
  return <><View accessibilityLabel={L('مشغّل التلاوة', 'Lecteur de récitation', 'Recitation player')} style={{ backgroundColor: t.dark ? '#143B2F' : '#0A3B2E', paddingHorizontal: 12, paddingTop: 6, paddingBottom: tabs ? 6 : ins.bottom + 6, ...(tabs ? { position: 'absolute', left: 0, right: 0, bottom: 58 + ins.bottom } : {}) }}><View style={[st.line, { maxWidth: 760, width: '100%', alignSelf: 'center' }]}>
    <Press label={L('خيارات التلاوة', 'Options de récitation', 'Recitation options')} onPress={() => setOpen(true)} style={{ flex: 1, minWidth: 0 }}><T v="medium" c="#FAF6EC" numberOfLines={1}>{N(m.label(i, lang))}</T><T v="small" c={s.error ? '#F3B1A5' : '#C9D9CD'} numberOfLines={1}>{s.error ? L('تعذّر التشغيل، تحقق من الاتصال', 'Lecture impossible, vérifiez la connexion', 'Could not play, check your connection') : `${lang === 'ar' ? rec.ar : rec.en} – ${riwayaName(rec.riwaya, lang)}`}</T></Press>
    <IconBtn n={lang === 'ar' ? 'skip-next' : 'skip-previous'} c="#FAF6EC" label={L('الآية السابقة', 'Verset précédent', 'Previous verse')} disabled={s.pos <= 0} onPress={prev} /><IconBtn n={s.error ? 'refresh' : s.loading ? 'loading' : s.playing ? 'pause-circle' : 'play-circle'} s={36} c="#E3C47C" label={s.playing ? L('إيقاف مؤقت', 'Pause', 'Pause') : L('تشغيل', 'Lire', 'Play')} onPress={toggle} /><IconBtn n={lang === 'ar' ? 'skip-previous' : 'skip-next'} c="#FAF6EC" label={L('الآية التالية', 'Verset suivant', 'Next verse')} disabled={s.pos + 1 >= s.queue.length} onPress={next} /><IconBtn n="close" s={20} c="#FAF6EC" label={L('إغلاق المشغّل', 'Fermer le lecteur', 'Close player')} onPress={stop} />
  </View></View><AudioOptions open={open} onClose={() => setOpen(false)} onGo={() => { setOpen(false); const x = m.ref(i); r.push({ pathname: '/reader/[n]', params: { n: x.s, a: x.a } }); }} /></>;
}
export function AudioOptions({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo?: () => void }) {
  const { L, lang, N } = useI18n(); const s = useStore((x) => x.settings); const p = usePlayer(); const reciters = useReciters(); const m = useMushaf(); const rec = currentReciter();
  return <Sheet open={open} onClose={onClose} title={L('خيارات التلاوة', 'Options de récitation', 'Recitation options')}>
    {onGo ? <Group><Row icon="book-open-page-variant" title={L('الذهاب إلى الآية الحالية', 'Aller au verset en cours', 'Go to current verse')} onPress={onGo} last /></Group> : null}
    <T v="h3">{L('تكرار كل آية', 'Répéter chaque verset', 'Repeat each verse')}</T><Chips wrap value={p.repeat} onChange={setRepeat} items={[1, 2, 3, 5, 10, 0].map((k) => ({ k, t: k ? N(`${k}×`) : L('بلا توقف', 'Sans fin', 'Non-stop') }))} />
    <Group><SwitchRow last title={L('إعادة المقطع كاملاً', 'Répéter tout le passage', 'Loop the whole passage')} on={p.loopRange} onChange={(v) => usePlayer.setState({ loopRange: v })} /></Group>
    <T v="h3">{L('السرعة', 'Vitesse', 'Speed')}</T><Chips wrap value={s.rate} onChange={setRate} items={[0.5, 0.75, 1, 1.25, 1.5, 2].map((k) => ({ k, t: N(`${k}×`) }))} />
    <Group title={L('القارئ', 'Récitateur', 'Reciter')}>{reciters.map((r, i) => <Row key={r.id} title={lang === 'ar' ? r.ar : r.en} sub={riwayaName(r.riwaya, lang)} on={r.id === rec?.id} last={i === reciters.length - 1} onPress={() => chooseReciter(r)} />)}</Group>{reciters.length ? null : <NoRecitation />}
    <T v="small" c="soft">{`${L('المصدر: EveryAyah.com، برواية', 'Source : EveryAyah.com, lecture', 'Source: EveryAyah.com,')} ${riwayaName(m.id, lang)}`}</T></Sheet>;
}

import { useReducer } from 'react';
import { View } from 'react-native';
import { canDownload, cancelDownload, deleteAll, deleteSurah, downloadedBytes, downloadSurah, surahDownloaded, useDownloads } from '../lib/downloads';
import { useI18n } from '../lib/i18n';
import { chooseReciter, currentReciter, play } from '../lib/player';
import { surahName } from '../lib/quran';
import { riwayaName } from '../lib/riwaya';
import { useMushaf, useReciters } from '../ui/hooks';
import { NoRecitation } from '../ui/riwaya';
import { Bar, Btn, Chips, confirm, Empty, Group, IconBtn, Row, Screen, st, T, toast } from '../ui/kit';
export default function Downloads() {
  const { L, N, lang } = useI18n(); const progress = useDownloads((s) => s.progress); const [, tick] = useReducer((x: number) => x + 1, 0); const m = useMushaf(); const reciters = useReciters(); const rec = currentReciter();
  if (!canDownload) return <Screen title={L('التلاوات المحمّلة', 'Récitations téléchargées', 'Downloaded recitations')}><Empty icon="cellphone-arrow-down" title={L('التحميل متاح في تطبيق الهاتف', 'Téléchargement disponible sur mobile', 'Downloads are available in the mobile app')} sub={L('يمكنك الاستماع هنا مباشرة عبر الإنترنت.', 'Ici, l’écoute se fait en ligne.', 'Here you can stream online.')} /></Screen>;
  if (!rec) return <Screen title={L('التلاوات المحمّلة', 'Récitations téléchargées', 'Downloaded recitations')}><NoRecitation /></Screen>;
  const get = (n: number) => downloadSurah(rec, n).then(tick).catch(() => toast(L('تعذّر التحميل، تحقق من الاتصال والمساحة', 'Échec : vérifiez la connexion et l’espace', 'Download failed; check connection and storage')));
  return <Screen title={L('التلاوات المحمّلة', 'Récitations téléchargées', 'Downloaded recitations')}><Chips value={rec.id} onChange={(id) => chooseReciter(reciters.find((r) => r.id === id)!)} items={reciters.map((r) => ({ k: r.id, t: lang === 'ar' ? r.ar : r.en }))} />
    <T v="smallM" c="goldInk">{`${L('برواية', 'Lecture', 'Riwaya')}: ${riwayaName(m.id, lang)}`}</T>
    <View style={st.between}><T c="soft">{N(`${L('المساحة المستخدمة', 'Espace utilisé', 'Space used')}: ${(downloadedBytes() / 1048576).toFixed(0)} MB`)}</T><Btn kind="danger" title={L('حذف الكل', 'Tout supprimer', 'Delete all')} onPress={() => confirm(L('حذف كل التلاوات؟', 'Supprimer toutes les récitations ?', 'Delete all recitations?'), L('يمكنك تحميلها من جديد لاحقاً.', 'Vous pourrez les retélécharger.', 'You can download them again later.'), L('حذف', 'Supprimer', 'Delete'), () => { deleteAll(); tick(); })} /></View>
    <Group>{m.surahs.map((s, i) => { const p = progress[`${rec.id}:${s.n}`]; const has = p === undefined && surahDownloaded(rec, s.n); return <Row key={s.n} title={N(`${s.n}. ${surahName(s, lang)}`)} sub={has ? L('متاحة دون اتصال', 'Disponible hors ligne', 'Available offline') : undefined} last={i === 113} right={p !== undefined ? <View style={[st.line, { width: 130 }]}><View style={{ flex: 1 }}><Bar v={p} /></View><IconBtn n="close" s={20} label={L('إلغاء التحميل', 'Annuler', 'Cancel download')} onPress={() => cancelDownload(rec, s.n)} /></View> : has ? <><IconBtn n="play" label={L('تشغيل', 'Lire', 'Play')} onPress={() => play(Array.from({ length: s.count }, (_, k) => s.start + k))} /><IconBtn n="delete-outline" s={21} label={L('حذف', 'Supprimer', 'Delete')} onPress={() => { deleteSurah(rec, s.n); tick(); }} /></> : <IconBtn n="download" c="primary" label={`${L('تحميل', 'Télécharger', 'Download')} ${surahName(s, lang)}`} onPress={() => void get(s.n)} />} />; })}</Group></Screen>;
}

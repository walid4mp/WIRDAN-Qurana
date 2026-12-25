import { useState } from 'react';
import { View } from 'react-native';
import { defaultRiwayaHere, homeCountry, inProgress } from '../lib/cities';
import { COUNTRIES } from '../lib/countries';
import { useI18n, type Lang } from '../lib/i18n';
import { isApproved, isAvailable, RIWAYAT, riwayaInfo, riwayaName, type Riwaya } from '../lib/riwaya';
import { useStore } from '../lib/store';
import { useRiwaya } from './hooks';
import { Btn, confirm, Group, Icon, Note, Press, Row, Sheet, T, toast } from './kit';

const IX = { ar: 0, fr: 1, en: 2 } as const;
const countryName = (c: string | undefined, lang: Lang) => (c ? COUNTRIES[c]?.[IX[lang]] ?? c : '');

/** Asks first when a place or a khatma would move to other page and verse numbers. */
export function useSwitchRiwaya() {
  const { L, lang } = useI18n(); const now = useRiwaya();
  return (r: Riwaya, done?: () => void) => {
    const go = () => { useStore.getState().setRiwaya(r); toast(`${L('الرواية الآن', 'Lecture', 'Now reading')}: ${riwayaName(r, lang)}`); };
    done?.(); // the sheet closes first, or it would cover the question
    if (r === now || !inProgress(useStore.getState())) { go(); return; }
    confirm(`${L('الانتقال إلى رواية', 'Passer à la lecture', 'Switch to')} ${riwayaName(r, lang)}${L('؟', ' ?', '?')}`,
      L('ترقيم الآيات وبدايات الصفحات يختلفان بين الروايتين. ستبقى علاماتك وسجلك وختماتك، وينتقل موضع القراءة والختمة الجارية إلى ما يقابلهما، وقد يتغير رقم الصفحة بصفحة واحدة. ستتوقف التلاوة الجارية.', 'La numérotation et le début des pages diffèrent. Vos signets, votre journal et vos khatmas restent ; la position et la khatma en cours passent à l’endroit correspondant, à une page près. La récitation en cours s’arrête.', 'Verse numbers and page starts differ. Your bookmarks, log and khatmas stay; your place and running khatma move to the matching spot, within one page. Any recitation playing will stop.'),
      L('انتقال', 'Changer', 'Switch'), go, false);
  };
}
export function RiwayaChoice({ onDone, title = true }: { onDone?: () => void; title?: boolean }) {
  const { L, lang } = useI18n(); const now = useRiwaya(); const s = useStore((x) => x.settings); const change = useSwitchRiwaya();
  return <Group title={title ? L('رواية القرآن الكريم', 'Lecture du Coran', 'Quran riwaya') : undefined}>{RIWAYAT.map((r, i) => { const open = isAvailable(r, s); const sub = `${riwayaInfo(r).count[IX[lang]]}، ${riwayaInfo(r).verses} ${L('آية', 'versets', 'verses')}`.replace('،', lang === 'ar' ? '،' : ',');
    return <Row key={r} title={riwayaName(r, lang)} on={r === now} last={i === RIWAYAT.length - 1} onPress={open ? () => change(r, onDone) : undefined} sub={!open ? L('النص جاهز وينتظر اعتماد المراجعة الشرعية', 'Texte prêt, en attente de validation par un spécialiste', 'Text ready, waiting for a specialist’s approval') : isApproved(r, s) ? sub : `${sub} – ${L('نسخة للمراجعة لم تُعتمد بعد', 'version de relecture, non validée', 'review copy, not approved yet')}`} />; })}</Group>;
}
/** Always visible above the page: which mushaf this is. */
export function RiwayaBadge({ c }: { c: string }) {
  const { L, lang } = useI18n(); const now = useRiwaya(); const ok = useStore((s) => isApproved(now, s.settings)); const [open, setOpen] = useState(false); const name = `${riwayaName(now, lang)}${ok ? '' : L(' (نسخة للمراجعة)', ' (relecture)', ' (review copy)')}`;
  return <><Press testID="riwaya" label={`${L('الرواية الحالية', 'Lecture actuelle', 'Current riwaya')}: ${name}`} onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, flexShrink: 1 }}><T v="smallM" c={c} numberOfLines={1} style={{ flexShrink: 1 }}>{lang === 'ar' ? `الرواية الحالية: ${name}` : name}</T><Icon n="chevron-down" s={16} c={c} /></Press>
    <Sheet open={open} onClose={() => setOpen(false)} title={L('رواية القرآن الكريم', 'Lecture du Coran', 'Quran riwaya')}><RiwayaChoice title={false} onDone={() => setOpen(false)} /><T v="small" c="soft">{L('لكل رواية نصها وترقيمها وصفحاتها وقرّاؤها، ولا تختلط إحداهما بالأخرى.', 'Chaque lecture a son texte, sa numérotation, ses pages et ses récitateurs.', 'Each riwaya has its own text, numbering, pages and reciters.')}</T></Sheet></>;
}
/** First run: says what was chosen and why. */
export function RiwayaNotice() {
  const { L, lang } = useI18n(); const now = useRiwaya(); const s = useStore((x) => x.settings); const [open, setOpen] = useState(false); const c = countryName(homeCountry(s), lang);
  return <View style={{ gap: 8 }}><Note icon="book-open-variant">{`${L('مصحفك برواية', 'Votre mushaf suit la lecture', 'Your mushaf is in')} ${riwayaName(now, lang)}${c && now === defaultRiwayaHere(s) ? L(`، وهي الشائعة في بلدك (${c})`, `, courante dans votre pays (${c})`, `, the usual one in your country (${c})`) : ''}. ${L('يمكنك تغييرها الآن أو لاحقاً من الإعدادات.', 'Modifiable maintenant ou plus tard dans les réglages.', 'You can change it now or later in Settings.')}`}</Note>
    <Btn kind="line" title={L('تغيير الرواية', 'Changer de lecture', 'Change riwaya')} onPress={() => setOpen(true)} /><Sheet open={open} onClose={() => setOpen(false)} title={L('رواية القرآن الكريم', 'Lecture du Coran', 'Quran riwaya')}><RiwayaChoice title={false} onDone={() => setOpen(false)} /></Sheet></View>;
}
/** For someone already reading: their mushaf never changes by itself, it is only suggested, once per country. */
export function RiwayaOffer() {
  const { L, lang } = useI18n(); const now = useRiwaya(); const s = useStore((x) => x.settings); const change = useSwitchRiwaya(); const home = homeCountry(s); const want = defaultRiwayaHere(s);
  if (!s.riwayaAuto || want === now || !isAvailable(want, s) || !home || s.riwayaAsked === home) return null;
  return <Group style={{ padding: 16, gap: 10 }}><T v="h3">{`${L('الشائع في', 'Lecture courante en', 'Usual in')} ${countryName(home, lang)}: ${riwayaName(want, lang)}`}</T><T v="small" c="soft">{`${L('أنت تقرأ الآن برواية', 'Vous lisez en', 'You are reading in')} ${riwayaName(now, lang)}. ${L('لن نغيّر شيئاً دون إذنك.', 'Rien ne change sans votre accord.', 'Nothing changes unless you say so.')}`}</T>
    <View style={{ flexDirection: 'row', gap: 10 }}><Btn style={{ flex: 1 }} title={L('التبديل', 'Changer', 'Switch')} onPress={() => change(want)} /><Btn kind="line" style={{ flex: 1 }} title={L('إبقاء الحالية', 'Garder', 'Keep mine')} onPress={() => useStore.getState().setSettings({ riwayaAsked: home })} /></View></Group>;
}
export function NoRecitation() { const { L, lang } = useI18n(); const now = useRiwaya(); return <Note icon="volume-off">{`${L('لا توجد تلاوة متاحة برواية', 'Aucune récitation disponible en', 'No recitation available in')} ${riwayaName(now, lang)}. ${L('لن نشغّل رواية أخرى بدلاً منها.', 'Aucune autre lecture ne sera jouée à la place.', 'Another riwaya will not be played instead.')}`}</Note>; }

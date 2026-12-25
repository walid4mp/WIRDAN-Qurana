import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { ADHKAR, dhikrText } from '../lib/adhkar';
import { GREETINGS } from '../lib/gallery';
import { useI18n } from '../lib/i18n';
import { quote, searchIn } from '../lib/mushaf';
import { DAILY_AYAT, translation } from '../lib/quran';
import { useMushaf } from '../ui/hooks';
import { useStore } from '../lib/store';
import { CardArt, DESIGNS, type Format } from '../ui/card';
import { PhotosDenied, saveCard, shareCard } from '../ui/capture';
import { Ar, Btn, Chips, Empty, Group, Note, Press, Screen, SearchBox, Sheet, st, SwitchRow, T, toast } from '../ui/kit';
import { useTheme } from '../ui/theme';
export default function Card() {
  const p = useLocalSearchParams<{ a?: string; d?: string; g?: string; f?: Format; s?: string }>(); const { L, P, N, lang } = useI18n(); const t = useTheme(); const w = Math.min(420, useWindowDimensions().width - 36); const ref = useRef<ComponentRef<typeof View>>(null);
  const [ayah, setAyah] = useState(p.a ? +p.a : DAILY_AYAT[0]); const [design, setDesign] = useState(+(p.s ?? 0)); const [format, setFormat] = useState<Format>(p.f ?? 'square'); const [tr, setTr] = useState(false); const [pick, setPick] = useState(false); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const s = useStore();
  const m = useMushaf(); const dua = p.d ? ADHKAR.find((x) => x.id === p.d) : undefined; const greet = p.g ? GREETINGS.find((x) => x.id === p.g) : undefined; const isAyah = !dua && !greet; const results = useMemo(() => (q ? [...new Set(searchIn(m, q, s.settings.translation, 30).ayat.map((i) => m.toHafs(i)[0]))] : DAILY_AYAT.slice(0, 20)), [q, s.settings.translation, m]);
  const ar = dua ? dhikrText(dua) : greet ? greet.text[lang === 'ar' ? 0 : lang === 'fr' ? 1 : 2] : `﴿${quote(m, ayah, lang).text}﴾`; const label = dua ? (lang === 'ar' ? dua.src : dua.srcEn ?? dua.src) : greet ? undefined : `${quote(m, ayah, 'ar').label}${m.id === 'warsh' ? '، برواية ورش' : ''}`; const tooLong = ar.length > (format === 'story' ? 1300 : 760);
  const run = async (f: typeof saveCard, ok?: string) => { setBusy(true); try { await f(ref, format); if (ok) toast(ok); if (isAyah && !s.cards.some((c) => c.ayah === ayah && c.design === design)) s.set({ cards: [{ id: `c${Date.now()}`, ayah, design, created: new Date().toISOString() }, ...s.cards].slice(0, 60) }); } catch (e) { toast(e instanceof PhotosDenied ? L('اسمح للتطبيق بحفظ الصور من إعدادات الجهاز', 'Autorisez l’enregistrement des photos dans les réglages', 'Allow saving photos in device settings') : L('تعذّر إنشاء الصورة، حاول مجدداً', 'Impossible de créer l’image, réessayez', 'Could not create the image, try again')); } finally { setBusy(false); } };
  return <Screen title={L('تصميم بطاقة', 'Créer une carte', 'Make a card')}>
    <View style={{ alignItems: 'center' }}><View ref={ref} collapsable={false} testID="card" style={{ width: w }}><CardArt design={design} format={format} width={w} ar={ar} quran={isAyah ? m.id : !!dua?.q} label={label} sub={isAyah && tr ? translation(s.settings.translation)[ayah] : undefined} /></View></View>
    {tooLong ? <Note>{L('هذا النص طويل، فقد يظهر بخط صغير. اختر قياس الهاتف أو آية أقصر.', 'Texte long : choisissez le format téléphone ou un verset plus court.', 'This text is long. Choose the phone size or a shorter verse.')}</Note> : null}
    <View style={[st.line, { gap: 10 }]}><Btn style={{ flex: 1 }} icon="download" title={L('حفظ', 'Enregistrer', 'Save')} loading={busy} onPress={() => run(saveCard, L('حُفظت الصورة', 'Image enregistrée', 'Image saved'))} /><Btn kind="soft" style={{ flex: 1 }} icon="share-variant" title={L('مشاركة', 'Partager', 'Share')} disabled={busy} onPress={() => run(shareCard)} /></View>
    <Chips wrap value={format} onChange={setFormat} items={[{ k: 'square', t: L('مربع', 'Carré', 'Square'), icon: 'square-outline' }, { k: 'story', t: L('خلفية هاتف', 'Fond d’écran', 'Phone wallpaper'), icon: 'cellphone' }]} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{DESIGNS.map((d) => <Press key={d.id} role="radio" checked={design === d.id} label={P(d.n)} onPress={() => setDesign(d.id)} style={{ alignItems: 'center', gap: 4 }}><View style={{ borderWidth: 3, borderColor: design === d.id ? t.gold : 'transparent', borderRadius: 10, overflow: 'hidden' }}><CardArt design={d.id} format="square" width={76} ar="" /></View><T v="small">{P(d.n)}</T></Press>)}</ScrollView>
    {isAyah ? <><Btn kind="line" icon="book-search-outline" title={N(`${L('تغيير الآية', 'Changer de verset', 'Change verse')} (${quote(m, ayah, lang).label})`)} onPress={() => setPick(true)} /><Group><SwitchRow last title={L('إضافة الترجمة', 'Ajouter la traduction', 'Add translation')} on={tr} onChange={setTr} /></Group></> : null}
    <Sheet open={pick} onClose={() => setPick(false)} title={L('اختر آية', 'Choisir un verset', 'Choose a verse')}><SearchBox value={q} onChange={setQ} placeholder={L('كلمة من الآية أو 2:255', 'Un mot ou 2:255', 'A word or 2:255')} />{results.length ? results.map((i) => <Press key={i} label={quote(m, i, lang).label} onPress={() => { setAyah(i); setPick(false); }} style={{ borderBottomWidth: 1, borderColor: t.line, paddingBottom: 8 }}><Ar quran={m.id} size={19} numberOfLines={3}>{quote(m, i, lang).text}</Ar><T v="smallM" c="goldInk">{N(quote(m, i, lang).label)}</T></Press>) : <Empty icon="magnify-close" title={L('لا نتائج', 'Aucun résultat', 'No results')} />}</Sheet></Screen>;
}

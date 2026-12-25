import { useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useI18n } from '../../lib/i18n';
import { meaning, searchIn } from '../../lib/mushaf';
import { surahName, type Surah } from '../../lib/quran';
import { placeAt, placeIndex, useStore } from '../../lib/store';
import { Ar, Btn, Chips, Empty, IconBtn, Press, Row, Screen, SearchBox, Star, st, T } from '../../ui/kit';
import { useMushaf } from '../../ui/hooks';
import { RiwayaBadge, RiwayaOffer } from '../../ui/riwaya';
import { useTheme } from '../../ui/theme';

type Tab = 'surah' | 'juz' | 'marks';
export default function Quran() {
  const { L, N, lang } = useI18n(); const r = useRouter(); const t = useTheme(); const [q, setQ] = useState(''); const dq = useDeferredValue(q); const [tab, setTab] = useState<Tab>('surah'); const [juz, setJuz] = useState<number | null>(null);
  const m = useMushaf(); const { settings, lastRead, bookmarks, toggleBookmark } = useStore(); const res = useMemo(() => (dq.trim() ? searchIn(m, dq, settings.translation) : null), [dq, settings.translation, m]);
  const go = (i: number) => { const x = m.ref(i); r.push({ pathname: '/reader/[n]', params: { n: x.s, a: x.a } }); };
  const verse = (i: number, right?: React.ReactNode) => <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: t.line }}><View style={st.between}><T v="smallM" c="goldInk">{N(`${m.label(i, lang)} (${L('صفحة', 'page', 'page')} ${m.pageOf(i)})`)}</T>{right}</View><Press role="link" label={m.label(i, lang)} onPress={() => go(i)}><Ar quran={m.id} size={21}>{m.ayat()[i]}</Ar>{lang !== 'ar' ? <T v="small" c="soft">{meaning(m, i, settings.translation)}</T> : null}</Press></View>;
  const surahRow = (s: Surah) => <Press role="link" label={`${L('سورة', 'Sourate', 'Surah')} ${surahName(s, lang)}`} onPress={() => r.push({ pathname: '/reader/[n]', params: { n: s.n } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, borderBottomWidth: 1, borderColor: t.line }}><Star size={42}><T v="num" center style={{ fontSize: 13 }}>{N(s.n)}</T></Star><View style={{ flex: 1 }}><T v="h3">{lang === 'ar' ? s.ar : s.tr}</T><T v="small" c="soft">{`${lang === 'ar' ? '' : `${lang === 'fr' ? s.fr : s.en}, `}${s.type === 'meccan' ? L('مكية', 'mecquoise', 'Meccan') : L('مدنية', 'médinoise', 'Medinan')}، ${N(s.count)} ${L('آية', 'versets', 'verses')}`.replace('،', lang === 'ar' ? '،' : ',')}</T></View>{lang !== 'ar' ? <Ar size={21} style={{ lineHeight: 34 }}>{s.ar}</Ar> : <T v="small" c="soft">{N(`${L('صفحة', 'p.', 'p.')} ${s.page}`)}</T>}</Press>;
  const marks = useMemo(() => [...new Set(bookmarks.map((b) => placeIndex(m.id, b)))], [bookmarks, m]);
  type Item = { k: string; el: () => React.ReactElement | null };
  const items: Item[] = useMemo(() => {
    if (res) return [...res.surahs.map((s) => ({ k: `s${s.n}`, el: () => surahRow(s) })), ...res.ayat.map((i) => ({ k: `a${i}`, el: () => verse(i) }))];
    if (tab === 'surah') return m.surahs.map((s) => ({ k: `s${s.n}`, el: () => surahRow(s) }));
    if (tab === 'marks') return marks.map((i) => ({ k: `b${i}`, el: () => verse(i, <IconBtn n="bookmark-remove-outline" s={20} label={L('إزالة العلامة', 'Retirer le signet', 'Remove bookmark')} onPress={() => toggleBookmark(placeAt(m.id, i))} />) }));
    return m.juz.map((start, j) => ({ k: `j${j}`, el: () => <View style={{ borderBottomWidth: 1, borderColor: t.line }}><Press label={`${L('الجزء', 'Juz', 'Juz')} ${j + 1}`} onPress={() => setJuz(juz === j ? null : j)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 }}><Star size={42}><T v="num" style={{ fontSize: 13 }}>{N(j + 1)}</T></Star><View style={{ flex: 1 }}><T v="h3">{`${L('الجزء', 'Juz', 'Juz')} ${N(j + 1)}`}</T><T v="small" c="soft">{N(m.label(start, lang))}</T></View><T v="small" c="soft">{N(`${L('صفحة', 'p.', 'p.')} ${m.pageOf(start)}`)}</T></Press>
      {juz === j ? <View style={{ paddingStart: 56, paddingBottom: 8 }}>{m.quarters.map((a, i) => [a, i] as const).filter(([, i]) => Math.floor(i / 8) === j).map(([a, i]) => <Press key={i} role="link" label={`${L('الحزب', 'Hizb', 'Hizb')} ${Math.floor(i / 4) + 1} ${i % 4}/4`} onPress={() => go(a)} style={{ flexDirection: 'row', gap: 12, minHeight: 44, alignItems: 'center' }}><T v="medium" c="goldInk" style={{ minWidth: 92 }}>{i % 4 ? N(`${['', '¼', '½', '¾'][i % 4]} ${L('الحزب', 'Hizb', 'Hizb')} ${Math.floor(i / 4) + 1}`) : N(`${L('الحزب', 'Hizb', 'Hizb')} ${Math.floor(i / 4) + 1}`)}</T><T c="soft" style={{ flex: 1 }}>{N(m.label(a, lang))}</T></Press>)}</View> : null}</View> }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res, tab, marks, juz, lang, t, N, m]);
  return <Screen back={false} scroll={false} title={L('القرآن الكريم', 'Le Saint Coran', 'The Noble Quran')} right={<><IconBtn n="download-outline" label={L('التلاوات المحمّلة', 'Récitations téléchargées', 'Downloaded recitations')} onPress={() => r.push('/downloads')} /><IconBtn n="book-check-outline" label={L('الختمة', 'Khatma', 'Khatma')} onPress={() => r.push('/khatma')} /></>}
    header={<View style={{ gap: 12 }}><SearchBox value={q} onChange={setQ} placeholder={L('ابحث في السور والآيات، أو 2:255', 'Sourate, mot ou 2:255', 'Surah, word, or 2:255')} />{!res ? <Chips value={tab} onChange={setTab} items={[{ k: 'surah', t: L('السور', 'Sourates', 'Surahs') }, { k: 'juz', t: L('الأجزاء والأحزاب', 'Juz et hizb', 'Juz & hizb') }, { k: 'marks', t: `${L('العلامات', 'Signets', 'Bookmarks')} ${N(marks.length)}` }]} /> : null}</View>}>
    <FlatList data={items} keyExtractor={(x) => x.k} renderItem={({ item }) => <View style={st.column}>{item.el()}</View>} keyboardShouldPersistTaps="handled" initialNumToRender={14} contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={!res && tab === 'surah' ? <View style={[st.column, { paddingBottom: 8, gap: 8 }]}><RiwayaBadge c="goldInk" /><RiwayaOffer />{lastRead ? <Row last icon="bookmark-check" title={L('تابع من حيث توقفت', 'Reprendre la lecture', 'Continue where you stopped')} sub={N(`${m.label(placeIndex(m.id, lastRead), lang)}، ${L('الجزء', 'juz', 'juz')} ${m.juzOf(placeIndex(m.id, lastRead))}`)} onPress={() => r.push({ pathname: '/reader/[n]', params: { n: 'last' } })} /> : null}</View> : undefined}
      ListEmptyComponent={res ? <Empty icon="book-search-outline" title={L('لا نتائج', 'Aucun résultat', 'No results')} sub={L('جرّب كلمة أقصر أو دون تشكيل.', 'Essayez un mot plus court.', 'Try a shorter word.')} /> : tab === 'marks' ? <Empty icon="bookmark-plus-outline" title={L('لا توجد علامات بعد', 'Aucun signet', 'No bookmarks yet')} sub={L('المس أي آية أثناء القراءة ثم اختر «حفظ علامة».', 'Touchez un verset puis « Ajouter un signet ».', 'Tap any verse while reading, then “Add bookmark”.')} action={<Btn kind="soft" title={L('افتح المصحف', 'Ouvrir le Mushaf', 'Open the mushaf')} onPress={() => r.push({ pathname: '/reader/[n]', params: { n: 1 } })} />} /> : undefined} />
  </Screen>;
}

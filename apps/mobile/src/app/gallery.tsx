import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import { AdSlot } from '../ads';
import { ADHKAR, dhikrText } from '../lib/adhkar';
import { GREETINGS } from '../lib/gallery';
import { useI18n } from '../lib/i18n';
import { quote } from '../lib/mushaf';
import { ayat, DAILY_AYAT } from '../lib/quran';
import type { Riwaya } from '../lib/riwaya';
import { useMushaf } from '../ui/hooks';
import { useRemote } from '../lib/remote';
import { useStore } from '../lib/store';
import { CardArt, FORMATS, type Format } from '../ui/card';
import { Btn, Chips, Empty, IconBtn, Press, Screen, T } from '../ui/kit';
import { useShare } from '../ui/content';
const VERSES = DAILY_AYAT.filter((i) => ayat()[i].length < 190); const DUAS = ADHKAR.filter((d) => d.ar && d.ar.length < 170 && ['quranic', 'prophetic', 'distress', 'rizq', 'ramadan', 'healing'].includes(d.cat));
type K = 'ayah' | 'wall' | 'dua' | 'friday' | 'ramadan' | 'eid' | 'mine';
export default function Gallery() {
  const { L, P } = useI18n(); const m = useMushaf(); const r = useRouter(); const [k, setK] = useState<K>('ayah'); const [more, setMore] = useState(12); const ww = Math.min(760, useWindowDimensions().width) - 36; const cols = ww > 560 ? 3 : 2; const w = Math.floor((ww - 12 * (cols - 1)) / cols); const cards = useStore((s) => s.cards); const remote = useRemote((s) => s.cards).filter((c) => c.category === k); const { share } = useShare(); const fmt: Format = k === 'wall' ? 'story' : 'square';
  type It = { id: string; ar: string; quran?: boolean | Riwaya; label?: string; design: number; q: Record<string, string> };
  const all: It[] = k === 'dua' ? DUAS.map((d, i) => ({ id: d.id, ar: dhikrText(d), label: d.src.slice(0, 40), design: (i * 3 + 1) % 8, q: { d: d.id } })) : k === 'mine' ? cards.map((c) => ({ id: c.id, ar: `﴿${quote(m, c.ayah, 'ar').text}﴾`, quran: m.id, label: quote(m, c.ayah, 'ar').label, design: c.design, q: { a: `${c.ayah}` } })) : k === 'ayah' || k === 'wall' ? VERSES.map((i, n) => ({ id: `${k}${i}`, ar: `﴿${quote(m, i, 'ar').text}﴾`, quran: m.id, label: quote(m, i, 'ar').label, design: (k === 'wall' ? n * 3 + 2 : n) % 8, q: { a: `${i}` } })) : GREETINGS.filter((g) => g.cat === k).map((g) => ({ id: g.id, ar: P(g.text), design: g.design, q: { g: g.id } }));
  return <Screen title={L('المعرض الإسلامي', 'Galerie islamique', 'Islamic gallery')} right={<IconBtn n="plus" label={L('بطاقة جديدة', 'Nouvelle carte', 'New card')} onPress={() => r.push('/card')} />} header={<Chips value={k} onChange={(x) => { setK(x); setMore(12); }} items={[{ k: 'ayah', t: L('آيات', 'Versets', 'Verses') }, { k: 'wall', t: L('خلفيات', 'Fonds d’écran', 'Wallpapers') }, { k: 'dua', t: L('أدعية', 'Invocations', 'Duas') }, { k: 'friday', t: L('الجمعة', 'Vendredi', 'Friday') }, { k: 'ramadan', t: L('رمضان', 'Ramadan', 'Ramadan') }, { k: 'eid', t: L('العيد', 'Aïd', 'Eid') }, { k: 'mine', t: L('بطاقاتي', 'Mes cartes', 'My cards') }]} />}>
    {all.length || remote.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{remote.map((c) => <Press key={c.id} label={P(c.title)} onPress={() => share(`${P(c.title)}\n${c.image}`)} style={{ width: w }}><Image source={{ uri: c.image }} accessibilityLabel={P(c.title)} style={{ width: w, height: w, borderRadius: 10 }} /><T v="small">{P(c.title)}</T></Press>)}{all.slice(0, more).map((c) => <Press key={c.id} label={c.label ?? c.ar} onPress={() => r.push({ pathname: '/card', params: { ...c.q, s: `${c.design}`, f: fmt } })} style={{ width: w, height: w * FORMATS[fmt], borderRadius: 10, overflow: 'hidden' }}><CardArt design={c.design} format={fmt} width={w} ar={c.ar} quran={c.quran} label={c.label} /></Press>)}</View> : <Empty icon="image-plus" title={L('لا توجد بطاقات محفوظة', 'Aucune carte enregistrée', 'No saved cards yet')} sub={L('صمّم بطاقة من آية تحبها وستجدها هنا.', 'Créez une carte à partir d’un verset ; elle apparaîtra ici.', 'Make a card from a verse you love and it will appear here.')} action={<Btn title={L('صمّم بطاقة', 'Créer une carte', 'Make a card')} onPress={() => r.push('/card')} />} />}
    {all.length > more ? <Btn kind="line" title={L('عرض المزيد', 'Afficher plus', 'Show more')} onPress={() => setMore(more + 12)} /> : null}<AdSlot placement="gallery_feed" /></Screen>;
}

import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { COUNTRIES } from '../lib/countries';
import { applyLocation, cityLoc, locate, LocationDenied, searchCities, searchOnline } from '../lib/cities';
import { useI18n } from '../lib/i18n';
import type { Loc } from '../lib/prayer';
import { useStore } from '../lib/store';
import { Btn, Group, Note, Row, SearchBox, T } from './kit';

export function LocationPicker({ onDone }: { onDone: () => void }) {
  const { L, lang } = useI18n(); const cur = useStore((s) => s.settings.location); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null); const [denied, setDenied] = useState(false);
  const [online, setOnline] = useState<(Loc & { region: string })[]>([]); const local = searchCities(q).slice(0, q ? 12 : 8);
  useEffect(() => { setOnline([]); if (q.trim().length < 2) return; let on = true; const t = setTimeout(() => searchOnline(q.trim(), lang).then((r) => { if (on) setOnline(r); }).catch(() => {}), 500); return () => { on = false; clearTimeout(t); }; }, [q, lang]);
  const choose = (l: Loc) => { applyLocation(l); onDone(); };
  const auto = async () => { setBusy(true); setErr(null); setDenied(false); try { choose(await locate(lang)); } catch (e) { setDenied(e instanceof LocationDenied); setErr(e instanceof LocationDenied ? L('لم يُسمح بالوصول إلى الموقع. ابحث عن مدينتك أدناه أو فعّل الإذن من إعدادات الجهاز.', 'Accès à la position refusé. Cherchez votre ville ci-dessous ou autorisez-le dans les réglages.', 'Location access was not allowed. Search for your city below or allow it in device settings.') : L('تعذّر تحديد الموقع. شغّل خدمة الموقع أو اختر مدينتك أدناه.', 'Position introuvable. Activez la localisation ou choisissez votre ville.', 'Could not find your location. Turn on location services or pick your city below.')); } finally { setBusy(false); } };
  const rest = online.filter((o) => !local.some((c) => Math.abs(c.lat - o.lat) < 0.15 && Math.abs(c.lon - o.lon) < 0.15));
  return <View style={{ gap: 14 }}><Btn icon="crosshairs-gps" title={L('تحديد موقعي تلقائياً', 'Me localiser', 'Use my location')} loading={busy} onPress={auto} />{err ? <Note icon="map-marker-off">{err}</Note> : null}{denied && Platform.OS !== 'web' ? <Btn kind="soft" title={L('فتح إعدادات الجهاز', 'Ouvrir les réglages', 'Open device settings')} onPress={() => Linking.openSettings()} /> : null}
    <SearchBox value={q} onChange={setQ} placeholder={L('ابحث عن مدينة', 'Rechercher une ville', 'Search for a city')} />
    {local.length || rest.length ? <Group>{local.map((c, i) => <Row key={`${c.n[2]}${c.lat}`} title={c.n[{ ar: 0, fr: 1, en: 2 }[lang]]} sub={COUNTRIES[c.country]?.[{ ar: 0, fr: 1, en: 2 }[lang]] ?? c.country} on={cur?.lat === c.lat && cur?.lon === c.lon} last={i === local.length - 1 && !rest.length} onPress={() => choose(cityLoc(c, lang))} />)}{rest.map((o, i) => <Row key={`${o.lat},${o.lon}`} title={o.name} sub={o.region} on={false} last={i === rest.length - 1} onPress={() => { const { region: _, ...l } = o; choose(l); }} />)}</Group> : <T c="soft">{L('لا توجد مدينة بهذا الاسم. اتصل بالإنترنت لتوسيع البحث.', 'Aucune ville trouvée. Connectez-vous pour élargir la recherche.', 'No city found. Connect to the internet to widen the search.')}</T>}</View>;
}

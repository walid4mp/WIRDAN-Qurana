import { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { AdSlot } from '../ads';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { dayKey } from '../lib/time';
import { cachedWeather, describe, fetchWeather, type Weather } from '../lib/weather';
import { NoLocation } from '../ui/content';
import { useFmt } from '../ui/hooks';
import { Btn, Empty, Group, Icon, IconBtn, Note, Press, Row, Screen, st, T } from '../ui/kit';
import { useTheme } from '../ui/theme';
import { useRouter } from 'expo-router';
export default function WeatherScreen() {
  const { L, P, N } = useI18n(); const t = useTheme(); const r = useRouter(); const f = useFmt(); const loc = useStore((s) => s.settings.location); const [w, setW] = useState<Weather | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const load = useCallback(async () => { if (!loc) return; setBusy(true); setErr(false); try { setW(await fetchWeather(loc)); } catch { setErr(true); } finally { setBusy(false); } }, [loc]); useEffect(() => { setW(null); if (loc) { cachedWeather(loc).then((c) => { if (c) setW((x) => x ?? c); }); void load(); } }, [loc, load]);
  const title = L('الطقس', 'Météo', 'Weather'); if (!loc) return <Screen title={title}><NoLocation /></Screen>; const d = w && describe(w.code, w.isDay);
  return <Screen title={title} right={<IconBtn n="refresh" disabled={busy} label={L('تحديث', 'Actualiser', 'Refresh')} onPress={load} />}><Press role="link" label={L('تغيير الموقع', 'Changer de lieu', 'Change location')} onPress={() => r.push('/location')} style={st.line}><Icon n="map-marker" c="primary" s={19} /><T v="medium" c="primary">{loc.name}</T></Press>
    {w && d ? <><View style={{ alignItems: 'center' }}><Icon n={d.icon} s={88} c="gold" /><T v="title" center style={{ fontSize: 60, lineHeight: 84 }}>{N(`${Math.round(w.temp)}°`)}</T><T v="h2" center>{P(d.n)}</T></View><View style={{ flexDirection: 'row' }}>{([['thermometer', L('المحسوسة', 'Ressenti', 'Feels like'), `${Math.round(w.feels)}°`], ['water-percent', L('الرطوبة', 'Humidité', 'Humidity'), `${w.humidity}%`], ['weather-windy', L('الرياح', 'Vent', 'Wind'), `${Math.round(w.wind)} ${L('كم/س', 'km/h', 'km/h')}`]] as const).map(([i, n, v]) => <View key={n} style={{ flex: 1, alignItems: 'center' }}><Icon n={i} c="primary" /><T v="h3" center>{N(v)}</T><T v="small" c="soft" center>{n}</T></View>)}</View>
      <Group title={L('الأيام القادمة', 'Prochains jours', 'Coming days')}>{w.daily.map((x, i) => { const y = describe(x.code); return <View key={x.key} style={[st.row, { borderBottomWidth: i === w.daily.length - 1 ? 0 : 1, borderColor: t.line }]}><T v="medium" style={{ flex: 1 }}>{i === 0 ? L('اليوم', 'Aujourd’hui', 'Today') : f.day(x.key)}</T><View style={[st.line, { width: 58, gap: 2 }]}><Icon n="water" s={14} c="faint" /><T v="small" c="soft">{N(`${x.rain}%`)}</T></View><Icon n={y.icon} c="goldInk" /><T v="num" style={{ minWidth: 34 }} center>{N(`${Math.round(x.max)}°`)}</T><T v="num" c="soft" style={{ minWidth: 34 }} center>{N(`${Math.round(x.min)}°`)}</T></View>; })}</Group>
      {err ? <Note icon="wifi-off">{L('لا يوجد اتصال، نعرض آخر بيانات محفوظة.', 'Hors ligne : dernières données enregistrées.', 'You are offline; showing the last saved data.')}</Note> : null}<Press role="link" label="Open-Meteo" onPress={() => Linking.openURL('https://open-meteo.com/')}><T v="small" c="soft" center>{`${L('آخر تحديث', 'Mise à jour', 'Last updated')}: ${f.time(new Date(w.at), undefined)}، ${f.greg(dayKey(new Date(w.at), loc.tz))}`}</T><T v="small" c="soft" center>{L('المصدر: Open-Meteo.com (CC BY 4.0)', 'Source : Open-Meteo.com (CC BY 4.0)', 'Source: Open-Meteo.com (CC BY 4.0)')}</T></Press></>
      : err ? <Empty icon="cloud-off-outline" title={L('تعذّر جلب الطقس', 'Météo indisponible', 'Could not load the weather')} sub={L('تحقق من اتصالك ثم أعد المحاولة.', 'Vérifiez votre connexion et réessayez.', 'Check your connection and try again.')} action={<Btn title={L('إعادة المحاولة', 'Réessayer', 'Try again')} loading={busy} onPress={load} />} /> : <T c="soft" center>{L('جارٍ التحميل…', 'Chargement…', 'Loading…')}</T>}<AdSlot placement="weather_bottom" /></Screen>;
}

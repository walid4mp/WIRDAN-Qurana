import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ADHKAR, CATEGORIES, dailyDhikr, dailyHadith, dhikrMeaning, dhikrText, hadithRef } from '../../lib/adhkar';
import { useI18n } from '../../lib/i18n';
import { PRAYER_NAMES, SALAHS } from '../../lib/prayer';
import { dailyAyah, dayNumber } from '../../lib/quran';
import { khatmaPlan, placeIndex, streak, useStore } from '../../lib/store';
import { countdown } from '../../lib/time';
import { cachedWeather, describe, fetchWeather, type Weather } from '../../lib/weather';
import { Sky, SKY } from '../../ui/art';
import { AyahBlock, InboxButton, NoLocation, useCurrentPrayer } from '../../ui/content';
import { useFmt, useMushaf, useRamadan } from '../../ui/hooks';
import { ExactPrompt } from '../../ui/exact';
import { Ar, Bar, Btn, Group, Icon, IconBtn, Press, Ring, Row, st, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

/* App-written encouragement – deliberately not presented as scripture. */
const MOTIVATION = [
  ['القليل الدائم يصنع فرقاً كبيراً. ما خطوتك اليوم؟', 'Peu mais régulier change tout. Quel est votre pas du jour ?', 'Little and often changes everything. What is today’s step?'],
  ['خمس دقائق مع القرآن الآن خير من انتظار وقت الفراغ.', 'Cinq minutes de Coran maintenant valent mieux qu’attendre du temps libre.', 'Five minutes of Quran now beats waiting for free time.'],
  ['فاتك أمس؟ اليوم صفحة جديدة، ابدأ من حيث أنت.', 'Hier vous a échappé ? Aujourd’hui est une nouvelle page.', 'Missed yesterday? Today is a new page; start where you are.'],
  ['رتّب يومك حول صلواتك يترتب لك الباقي.', 'Organisez la journée autour des prières, le reste suivra.', 'Plan the day around your prayers and the rest will follow.'],
  ['ابتسامة، كلمة طيبة، مساعدة صغيرة: أبواب الخير كثيرة.', 'Un sourire, un mot gentil, un petit service : le bien a mille portes.', 'A smile, a kind word, a small favour: good has many doors.'],
  ['ادعُ لوالديك اليوم، واتصل بمن لم تسمع صوته منذ مدة.', 'Priez pour vos parents, et appelez un proche oublié.', 'Pray for your parents today, and call someone you have not heard from.'],
  ['ضع هاتفك جانباً عشر دقائق، وأكثر من ذكر الله.', 'Posez le téléphone dix minutes pour le dhikr.', 'Put the phone aside for ten minutes of dhikr.'],
] as const;

export default function Home() {
  const { L, P, N, lang } = useI18n(); const r = useRouter(); const t = useTheme(); const ins = useSafeAreaInsets(); const { now, p, key } = useCurrentPrayer(); const f = useFmt(); const ram = useRamadan(); const s = useStore(); const m = useMushaf();
  const loc = s.settings.location; const [w, setW] = useState<Weather | null>(null);
  useEffect(() => { setW(null); if (!loc) return; let on = true; cachedWeather(loc).then((c) => { if (on && c) setW(c); if (!c || Date.now() - Date.parse(c.at) > 36e5) fetchWeather(loc).then((x) => { if (on) setW(x); }).catch(() => {}); }); return () => { on = false; }; }, [loc]);
  const cur = p?.current ?? 'dhuhr'; const sky = SKY[cur]; const wx = w ? describe(w.code, w.isDay) : null;
  const k = s.khatmas.find((x) => !x.completed); const plan = k ? khatmaPlan(k, key) : null;
  const doneAdhkar = Object.entries(s.adhkar[key] ?? {}).filter(([id, n]) => { const d = ADHKAR.find((x) => x.id === id); return d && n >= d.count; }).length;
  const prayed = Object.keys(s.prayerLog[key] ?? {}).length; const dhikr = dailyDhikr(key); const hadith = dailyHadith(key); const mins = p ? (+now - +p.since) / 6e4 : 0; const days = streak(s.xpLog, key);
  const morning = p && ['fajr', 'sunrise'].includes(p.current), evening = p && ['asr', 'maghrib'].includes(p.current);
  const links: [string, string, string, string][] = [['/khatma', 'book-check-outline', L('الختمة', 'Khatma', 'Khatma'), ''], ['/ramadan', 'moon-waning-crescent', L('رمضان', 'Ramadan', 'Ramadan'), ''], ['/quiz', 'help-circle-outline', L('المسابقات', 'Quiz', 'Quiz'), ''], ['/challenges', 'trophy-outline', L('التحديات', 'Défis', 'Challenges'), ''], ['/gallery', 'image-multiple-outline', L('المعرض', 'Galerie', 'Gallery'), ''], ['/qibla', 'compass-outline', L('القبلة', 'Qibla', 'Qibla'), ''], ['/alarms', 'alarm', L('المنبهات', 'Alarmes', 'Alarms'), ''], ['/weather', 'weather-partly-cloudy', L('الطقس', 'Météo', 'Weather'), '']];
  return <ScrollView contentContainerStyle={{ paddingBottom: 110 }} style={{ backgroundColor: t.bg }}>
    <Sky p={cur} progress={p?.progress ?? 0.5}><View style={[st.column, { paddingTop: ins.top + 8, gap: 2 }]}>
      <View style={st.between}><View style={{ flex: 1 }}><T v="h2" c={sky.ink}>{`${f.day(key)} ${f.hijri(key)}`}</T><T v="small" c={sky.soft}>{f.greg(key)}</T></View><InboxButton c={sky.ink} /></View>
      <View style={[st.between, { minHeight: 34 }]}><Press role="link" label={L('تغيير الموقع', 'Changer de lieu', 'Change location')} onPress={() => r.push('/location')} style={st.line}><Icon n="map-marker" s={17} c={sky.soft} /><T v="smallM" c={sky.ink}>{loc?.name ?? L('لا يوجد موقع', 'Aucun lieu', 'No location')}</T></Press>{wx && w ? <Press role="link" label={L('الطقس', 'Météo', 'Weather')} onPress={() => r.push('/weather')} style={st.line}><Icon n={wx.icon} s={20} c={sky.ink} /><T v="smallM" c={sky.ink}>{N(`${Math.round(w.temp)}°`)} {P(wx.n)}</T></Press> : null}</View>
      {p ? <Press role="link" label={L('الصلاة القادمة', 'Prochaine prière', 'Next prayer')} onPress={() => r.push('/prayer')} style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 22 }}><T v="medium" c={sky.soft} center>{`${L('الصلاة القادمة', 'Prochaine prière', 'Next prayer')}: ${P(PRAYER_NAMES[p.next])} ${f.time(p.nextAt)}`}</T><T v="title" c={sky.ink} center testID="countdown" style={{ fontSize: 50, lineHeight: 74, fontVariant: ['tabular-nums'] }}>{N(countdown(+p.nextAt - +now))}</T>
        <T v="small" c={sky.soft} center>{p.current === 'sunrise' ? L('خرج وقت الفجر', 'Le temps du Fajr est passé', 'Fajr time has ended') : mins < 20 ? `${L('حان وقت', 'C’est l’heure de', 'It is time for')} ${P(PRAYER_NAMES[p.current])}` : `${L('أنت الآن في وقت', 'Temps en cours :', 'Now in the time of')} ${P(PRAYER_NAMES[p.current])}`}</T></Press> : <View style={{ paddingVertical: 26 }}><NoLocation /></View>}
    </View></Sky>
    <View style={[st.column, { paddingTop: 22, gap: 30 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{SALAHS.map((x) => { const on = !!s.prayerLog[key]?.[x]; const due = !p || +now >= +p.today[x]; return <Press key={x} role="checkbox" checked={on} disabled={!due && !on} label={`${L('صلّيت', 'Prié', 'Prayed')} ${P(PRAYER_NAMES[x])}`} onPress={() => s.togglePrayer(key, x)} style={{ alignItems: 'center', gap: 2, minWidth: 56 }}><Icon n={on ? 'check-decagram' : 'decagram-outline'} s={32} c={on ? 'primary' : due ? 'goldInk' : 'faint'} /><T v="smallM">{P(PRAYER_NAMES[x])}</T>{p ? <T v="small" c="soft">{f.time(p.today[x])}</T> : null}</Press>; })}</View>
      {s.settings.notifications ? <ExactPrompt /> : null}
      {ram.active || (ram.daysUntil > 0 && ram.daysUntil <= 60) ? <Row last chevron icon="moon-waning-crescent" title={ram.active ? `${L('رمضان، اليوم', 'Ramadan, jour', 'Ramadan, day')} ${N(ram.day)}` : `${L('بقي على رمضان', 'Avant Ramadan :', 'Until Ramadan:')} ${N(ram.daysUntil)} ${L('يوماً', 'jours', 'days')}`} sub={ram.active ? L('الإفطار والإمساكية ومتابعة الصيام', 'Iftar, calendrier et suivi du jeûne', 'Iftar, timetable and fasting log') : L('تقديري حسب تقويم أم القرى', 'Estimation selon Oum al-Qoura', 'Estimated from Umm al-Qura')} onPress={() => r.push('/ramadan')} /> : null}
      {morning || evening ? <Btn icon={morning ? 'weather-sunset-up' : 'weather-sunset-down'} kind="soft" title={morning ? L('أذكار الصباح', 'Adhkar du matin', 'Morning adhkar') : L('أذكار المساء', 'Adhkar du soir', 'Evening adhkar')} onPress={() => r.push(morning ? '/adhkar/morning' : '/adhkar/evening')} /> : null}
      <AyahBlock i={dailyAyah(key)} title={L('آية اليوم', 'Verset du jour', 'Verse of the day')} />
      <View style={{ gap: 12 }}><T v="h2" accessibilityRole="header">{L('يومك', 'Votre journée', 'Your day')}</T><View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>{([[prayed / 5, `${prayed}/5`, L('الصلوات', 'Prières', 'Prayers'), '/progress'], [doneAdhkar / s.goals.adhkar, `${doneAdhkar}/${s.goals.adhkar}`, L('الأذكار', 'Adhkar', 'Adhkar'), '/adhkar'], [(s.pagesLog[key] ?? 0) / s.goals.pages, `${s.pagesLog[key] ?? 0}/${s.goals.pages}`, L('الصفحات', 'Pages', 'Pages'), '/khatma'], [Math.min(1, days / 7), `${days}`, L('أيام متتالية', 'Jours de suite', 'Day streak'), '/progress']] as const).map(([v, n, l, u]) => <Press key={l} role="link" label={`${l} ${n}`} onPress={() => r.push(u)} style={{ alignItems: 'center', gap: 4 }}><Ring v={v} size={68}><T v="num" center>{N(n)}</T></Ring><T v="small" c="soft">{l}</T></Press>)}</View></View>
      <Press role="link" label={L('تقدم الختمة', 'Progression de la khatma', 'Khatma progress')} onPress={() => r.push('/khatma')} style={{ gap: 8 }}><View style={st.between}><T v="h2">{k ? k.name : L('ابدأ ختمتك', 'Commencez une khatma', 'Start a khatma')}</T><T v="num" c="goldInk">{N(`${Math.floor((plan?.progress ?? 0) * 100)}%`)}</T></View><Bar v={plan?.progress ?? 0} /><T v="small" c="soft">{k && plan ? (plan.doneToday >= plan.target ? L('أتممت ورد اليوم، تقبّل الله', 'Wird du jour accompli', 'Today’s wird is complete') : `${L('ورد اليوم: صفحات', 'Wird du jour : pages', 'Today: pages')} ${N(plan.from)}–${N(plan.to)}`) : L('اختر مدة ونقسم لك المصحف ورداً يومياً', 'Choisissez une durée, nous répartissons le Mushaf', 'Pick a duration and we divide the mushaf for you')}</T></Press>
      {s.lastRead ? <Row last chevron icon="bookmark-outline" title={L('تابع القراءة', 'Reprendre la lecture', 'Continue reading')} sub={N(m.label(placeIndex(m.id, s.lastRead), lang))} onPress={() => r.push({ pathname: '/reader/[n]', params: { n: 'last' } })} /> : null}
      <View style={{ gap: 14 }}><T v="h2" accessibilityRole="header">{L('الأقسام', 'Sections', 'Sections')}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 }}>{links.map(([u, i, n]) => <Press key={u} role="link" label={n} onPress={() => r.push(u as '/')} style={{ width: '25%', alignItems: 'center', gap: 5 }}><Icon n={i} s={29} c="primary" /><T v="smallM" center>{n}</T></Press>)}</View></View>
      <View style={{ gap: 6 }}><View style={st.between}><T v="h2" accessibilityRole="header">{L('ذكر اليوم', 'Dhikr du jour', 'Dhikr of the day')}</T><IconBtn n="open-in-new" s={20} c="soft" label={P(CATEGORIES.find((c) => c[0] === dhikr.cat)!.slice(2))} onPress={() => r.push(`/adhkar/${dhikr.cat}`)} /></View><Ar>{dhikrText(dhikr)}</Ar>{lang !== 'ar' ? <T c="soft">{dhikrMeaning(dhikr, lang)}</T> : null}<T v="small" c="goldInk">{lang === 'ar' ? dhikr.src : dhikr.srcEn ?? dhikr.src}</T></View>
      <Press role="link" label={L('حديث اليوم', 'Hadith du jour', 'Hadith of the day')} onPress={() => r.push('/hadith')} style={{ gap: 6 }}><T v="h2">{L('حديث اليوم', 'Hadith du jour', 'Hadith of the day')}</T><Ar>{hadith.ar}</Ar>{lang !== 'ar' ? <T c="soft">{hadith.en}</T> : null}<T v="small" c="goldInk">{hadithRef(hadith, lang)}</T></Press>
      <Group style={{ backgroundColor: t.goldTint, padding: 18 }}><T v="h3" c="goldInk">{L('دفعة اليوم', 'L’élan du jour', 'Today’s nudge')}</T><T>{P(MOTIVATION[dayNumber(key) % MOTIVATION.length])}</T></Group>
    </View></ScrollView>;
}

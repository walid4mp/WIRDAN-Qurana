import { Stack, usePathname, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { AppState, I18nManager, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ACHIEVEMENTS } from '../lib/challenges';
import { loadSession } from '../lib/api';
import { onOpen, reschedule, startBackground } from '../lib/notifications';
import { flushUsage, loadRemote, reportError, track } from '../lib/remote';
import { levelOf, streak, todayKey, useStore } from '../lib/store';
import { syncNow, watchForSync } from '../lib/sync';
import { useI18n } from '../lib/i18n';
import { Btn, Dir, Overlays, T, toast } from '../ui/kit';
import { stop } from '../lib/player';
import { activeRiwaya } from '../lib/riwaya';
import { MiniPlayer } from '../ui/player';
import { useTheme } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => { reportError(error); }, [error]);
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: '#FAF6EC' }}><T v="h2" c="#12271F" center>حدث خطأ غير متوقع – Une erreur est survenue – Something went wrong</T><Btn title="إعادة المحاولة / Réessayer / Retry" onPress={retry} /></View>;
}
/** Awards achievements as soon as the saved progress satisfies them. */
function checkAchievements() {
  const s = useStore.getState(); const st = streak(s.xpLog, todayKey()); const lv = levelOf(s.xp).level;
  const got = ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && a.test(s, st, lv));
  if (got.length) { s.set({ achievements: { ...s.achievements, ...Object.fromEntries(got.map((a) => [a.id, todayKey()])) } }); const i = { ar: 0, fr: 1, en: 2 }[s.settings.lang]; toast(`${['وسام جديد', 'Nouveau badge', 'New badge'][i]} : ${got[0].title[i]}`); }
}
/** Every screen that needs onboarding first. Listed by name: an unlisted one would become the first screen of a new install. */
const SCREENS = ['about', 'account', 'adhkar/[cat]', 'alarms', 'article/[id]', 'articles', 'card', 'challenges', 'downloads', 'gallery', 'hadith', 'inbox', 'khatma', 'leaderboard', 'legal/[doc]', 'location', 'notifications', 'prayer-settings', 'privacy', 'progress', 'qibla', 'quiz', 'quiz-play', 'ramadan', 'reader/[n]', 'settings', 'timetable', 'weather'];
function useServices(ready: boolean) {
  const router = useRouter(); const path = usePathname();
  useEffect(() => { track(path.split('/').slice(0, 2).join('/') || '/'); }, [path]);
  useEffect(() => {
    if (!ready) return;
    void loadRemote(); void loadSession().then(() => syncNow()).catch(() => {}); void startBackground(); void reschedule();
    let t: ReturnType<typeof setTimeout>;
    // Any change that affects alerts rebuilds the schedule shortly after the last edit.
    const a = useStore.subscribe((s, p) => {
      if (s.settings !== p.settings || s.alarms !== p.alarms || s.khatmas !== p.khatmas) { clearTimeout(t); t = setTimeout(() => void reschedule(), 1200); }
      if (s.xp !== p.xp || s.fasting !== p.fasting || s.quiz !== p.quiz) setTimeout(checkAchievements, 0);
    });
    // One mushaf at a time: when it changes, the recitation of the other one stops and running khatmas move to matching pages.
    useStore.getState().alignKhatmas(); const e = useStore.subscribe((s, p) => { if (s.settings !== p.settings && activeRiwaya(s.settings) !== activeRiwaya(p.settings)) { stop(); s.alignKhatmas(); } });
    const b = watchForSync();
    const c = AppState.addEventListener('change', (st) => { if (st === 'active') { void reschedule(); void syncNow().catch(() => {}); void loadRemote(); } else if (st === 'background') void flushUsage(); });
    const d = onOpen((u) => { if (/^\/[\w/-]*(\?auto=1)?$/.test(u)) router.push(u as '/'); });
    return () => { clearTimeout(t); a(); e(); b(); c.remove(); d(); };
  }, [ready, router]);
}
export default function Layout() {
  const [fonts, fontError] = useFonts({
    AmiriQuran: require('@expo-google-fonts/amiri-quran/400Regular/AmiriQuran_400Regular.ttf'), Amiri: require('@expo-google-fonts/amiri/400Regular/Amiri_400Regular.ttf'), AmiriB: require('@expo-google-fonts/amiri/700Bold/Amiri_700Bold.ttf'),
    Warsh: require('../../assets/fonts/uthmanic_warsh_v21.ttf'),
    Head: require('@expo-google-fonts/el-messiri/600SemiBold/ElMessiri_600SemiBold.ttf'), HeadB: require('@expo-google-fonts/el-messiri/700Bold/ElMessiri_700Bold.ttf'),
    Body: require('@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf'), BodyM: require('@expo-google-fonts/ibm-plex-sans-arabic/500Medium/IBMPlexSansArabic_500Medium.ttf'), BodyB: require('@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf'),
  });
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => { const u = useStore.persist.onFinishHydration(() => setHydrated(true)); if (useStore.persist.hasHydrated()) setHydrated(true); return u; }, []);
  const ready = (fonts || !!fontError) && hydrated; const t = useTheme(); const { lang, rtl } = useI18n(); const onboarded = useStore((s) => s.onboarded);
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  useEffect(() => { void SystemUI.setBackgroundColorAsync(t.bg); }, [t.bg]);
  useEffect(() => { if (Platform.OS === 'web') { document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr'; } else if (I18nManager.isRTL !== rtl) { I18nManager.allowRTL(rtl); I18nManager.forceRTL(rtl); } }, [lang, rtl]);
  useServices(ready);
  // These screens start with a dark sky or banner in both themes, so the phone's clock must be light there.
  const path = usePathname(); const darkTop = !onboarded || path === '/' || path === '/adhan';
  if (!ready) return null;
  return <SafeAreaProvider><Dir style={{ backgroundColor: t.bg }}><StatusBar style={t.dark || darkTop ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'default' }}>
      <Stack.Protected guard={onboarded}><Stack.Screen name="(tabs)" /><Stack.Screen name="adhan" options={{ presentation: 'fullScreenModal' }} />{SCREENS.map((n) => <Stack.Screen key={n} name={n} />)}</Stack.Protected>
      <Stack.Protected guard={!onboarded}><Stack.Screen name="onboarding" /></Stack.Protected>
    </Stack><MiniPlayer /><Overlays /></Dir></SafeAreaProvider>;
}

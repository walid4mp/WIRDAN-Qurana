import { useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n, type Lang } from '../lib/i18n';
import { exactAllowed, permission } from '../lib/notifications';
import { useStore } from '../lib/store';
import { changeLanguage } from '../ui/language';
import { Lattice, Logo } from '../ui/art';
import { ExactAsk } from '../ui/exact';
import { Btn, Group, Row, T } from '../ui/kit';
import { followCountry } from '../lib/cities';
import { RiwayaNotice } from '../ui/riwaya';
import { LocationPicker } from '../ui/location';

export default function Onboarding() {
  const { L, lang } = useI18n(); const [step, setStep] = useState(0); const s = useStore((x) => x.settings); const ins = useSafeAreaInsets(); const done = () => useStore.getState().set({ onboarded: true });
  // Back from the system page with the permission given: nothing is left to ask.
  useEffect(() => { if (step !== 3) return; const a = AppState.addEventListener('change', (x) => { if (x === 'active') void exactAllowed().then((ok) => { if (ok) useStore.getState().set({ onboarded: true }); }); }); return () => a.remove(); }, [step]);
  return <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: ins.bottom + 24 }} keyboardShouldPersistTaps="handled">
    <View style={{ backgroundColor: '#0A3B2E', alignItems: 'center', paddingTop: ins.top + 44, paddingBottom: 36, gap: 10, overflow: 'hidden' }}><Lattice color="#D9B563" opacity={0.16} size={76} /><Logo size={96} /><T v="title" c="#FAF6EC" center>WIRDAN | Qurana</T><T c="#C9D9CD" center style={{ paddingHorizontal: 24 }}>{L('صلاتك ووردك وأذكارك في مكان واحد', 'Vos prières, votre wird et vos adhkar réunis', 'Your prayers, wird and adhkar in one place')}</T></View>
    <View style={{ padding: 20, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
      {step === 0 ? <><Group title={L('اختر لغتك', 'Choisissez votre langue', 'Choose your language')}>{([['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']] as [Lang, string][]).map(([k, n], i) => <Row key={k} title={n} on={lang === k} last={i === 2} onPress={() => changeLanguage(k)} />)}</Group><Btn title={L('متابعة', 'Continuer', 'Continue')} onPress={() => setStep(1)} /></> : null}
      {step === 1 ? <><T v="h2">{L('أين تصلّي؟', 'Où priez-vous ?', 'Where do you pray?')}</T><T c="soft">{L('نحتاج مدينتك لحساب المواقيت على جهازك.', 'Votre ville sert à calculer les horaires sur votre appareil.', 'Your city is used to calculate times on your device.')}</T><LocationPicker onDone={() => setStep(2)} /><Btn kind="line" title={L('لاحقاً', 'Plus tard', 'Later')} onPress={() => { followCountry(); setStep(2); }} /></> : null}
      {step === 2 ? <><RiwayaNotice /><T v="h2">{L('هل نذكّرك بالصلاة؟', 'Des rappels de prière ?', 'Would you like prayer reminders?')}</T><T c="soft">{L('تنبيهات محلية تعمل دون اتصال ودون فتح التطبيق، وتتحكم في كل واحد منها.', 'Des alertes locales, sans connexion ni ouverture de l’application, toutes réglables.', 'Local alerts that work offline and without opening the app. You control each one.')}</T>
        <Btn icon="bell-ring" title={L('تفعيل التنبيهات', 'Activer les notifications', 'Turn on notifications')} onPress={async () => { const ok = await permission(true).catch(() => false); useStore.getState().setSettings({ notifications: ok }); if (ok && !(await exactAllowed())) setStep(3); else done(); }} /><Btn kind="line" title={L('ليس الآن', 'Pas maintenant', 'Not now')} onPress={done} />{!s.location ? <T v="small" c="soft">{L('لم تختر مدينة بعد؛ يمكنك اختيارها من شاشة الصلاة.', 'Aucune ville choisie ; vous pourrez le faire dans l’écran Prière.', 'No city chosen yet; you can pick one on the Prayer screen.')}</T> : null}</> : null}
      {step === 3 ? <><T v="h2">{L('خطوة أخيرة لتنبيه دقيق', 'Dernière étape pour des alertes à l’heure', 'One last step for alerts on time')}</T><ExactAsk /><Btn kind="line" title={L('المتابعة دون ذلك', 'Continuer sans', 'Continue without it')} onPress={done} /></> : null}
    </View></ScrollView>;
}

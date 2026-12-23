import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { exactAllowed, requestExact, reschedule } from '../lib/notifications';
import { Btn, Note } from './kit';
/** Android 14 and later leave exact alarms off for new apps, and prayer alerts then arrive late. True while that is the case. */
export function useLateAlerts() {
  const [late, setLate] = useState(false);
  const check = useCallback(async () => { const ok = await exactAllowed(); setLate(!ok); return ok; }, []);
  useEffect(() => { void check(); const a = AppState.addEventListener('change', (s) => { if (s === 'active') void check(); }); return () => a.remove(); }, [check]);
  return late;
}
export function ExactAsk() {
  const { L } = useI18n();
  return <View style={{ gap: 10 }}><Note icon="alarm-light-outline">{L('قد يؤخر أندرويد تنبيهات الصلاة عن وقتها. لتصلك في وقتها تماماً، فعّل «المنبهات والتذكيرات» لهذا التطبيق.', 'Android peut retarder les alertes de prière. Pour les recevoir à l’heure exacte, activez « Alarmes et rappels » pour cette application.', 'Android may delay prayer alerts. To get them exactly on time, turn on “Alarms & reminders” for this app.')}</Note>
    <Btn icon="alarm-check" title={L('السماح بالمنبهات الدقيقة', 'Autoriser les alarmes exactes', 'Allow exact alarms')} onPress={() => { requestExact().then(() => reschedule()).catch(() => Linking.openSettings()); }} /></View>;
}
/** Shown wherever alerts matter, until the permission is given. */
export function ExactPrompt() { return useLateAlerts() ? <ExactAsk /> : null; }

import * as Notifications from 'expo-notifications';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { LIMITS, plan } from './schedule';
import { translate } from './i18n';
import { useStore, type SoundId } from './store';

export const supported = Platform.OS !== 'web';
const FILES: Record<SoundId, string | null> = { adhan: Platform.OS === 'ios' ? 'takbir.wav' : 'adhan.mp3', takbir: 'takbir.wav', default: 'default', chime: 'chime.wav', bell: 'bell.wav', dawn: 'dawn.wav', silent: null };
export const SOUNDS: { id: SoundId; n: readonly [string, string, string]; asset?: number }[] = [
  // iOS plays at most 30 seconds of an alert's sound, so there the full adhan starts once the alert is opened.
  { id: 'adhan', n: ['الأذان', 'Adhan', 'Adhan'], asset: require('../../assets/sounds/adhan.mp3') },
  { id: 'takbir', n: ['التكبيرات الأولى (30 ثانية)', 'Premiers takbirs (30 s)', 'Opening takbirs (30 s)'], asset: require('../../assets/sounds/takbir.wav') },
  { id: 'default', n: ['نغمة الجهاز', 'Son du téléphone', 'Device sound'] },
  { id: 'chime', n: ['رنين هادئ', 'Carillon doux', 'Soft chime'], asset: require('../../assets/sounds/chime.wav') },
  { id: 'bell', n: ['جرس', 'Cloche', 'Bell'], asset: require('../../assets/sounds/bell.wav') },
  { id: 'dawn', n: ['نسيم الفجر (متدرج)', 'Aube (progressif)', 'Dawn (gradual)'], asset: require('../../assets/sounds/dawn.wav') },
  { id: 'silent', n: ['صامت', 'Silencieux', 'Silent'] },
];
const TASK = 'wirdan-reschedule';
if (supported) {
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
  // The OS runs this periodically, so the rolling window keeps being extended without opening the app.
  TaskManager.defineTask(TASK, async () => {
    try { await useStore.persist.rehydrate(); await reschedule(); return BackgroundTask.BackgroundTaskResult.Success; } catch { return BackgroundTask.BackgroundTaskResult.Failed; }
  });
}
async function channels() {
  if (Platform.OS !== 'android') return;
  const lang = useStore.getState().settings.lang;
  for (const s of SOUNDS) for (const alarm of [false, true]) {
    // A channel's sound cannot change after creation, hence one channel per sound.
    await Notifications.setNotificationChannelAsync(`${alarm ? 'alarm' : 'info'}-${s.id}`, {
      name: `${alarm ? translate(lang, 'الصلاة والمنبهات', 'Prière et alarmes', 'Prayer & alarms') : translate(lang, 'تذكيرات', 'Rappels', 'Reminders')} – ${translate(lang, ...s.n)}`,
      importance: alarm ? Notifications.AndroidImportance.MAX : Notifications.AndroidImportance.DEFAULT, sound: FILES[s.id],
      vibrationPattern: s.id === 'silent' ? null : [0, 300, 200, 300], lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      ...(alarm && s.id !== 'silent' ? { audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM, contentType: Notifications.AndroidAudioContentType.SONIFICATION } } : {}),
    });
  }
}
export async function permission(ask: boolean) {
  if (!supported) return false;
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && ask && p.canAskAgain) { await channels(); p = await Notifications.requestPermissionsAsync(); }
  return p.granted;
}
export async function exactAllowed() { if (Platform.OS !== 'android') return true; return (await Notifications.getExactAlarmPermissionsAsync().catch(() => ({ granted: true }))).granted; }
export const requestExact = () => Notifications.requestExactAlarmPermissionsAsync();
let running: Promise<number> | null = null; let again = false;
/** Rebuilds every scheduled notification. Calls are serialised; a call during a run triggers one more run. */
export function reschedule(): Promise<number> {
  if (!supported) return Promise.resolve(0);
  if (running) { again = true; return running; }
  running = (async () => {
    try {
      let count = 0;
      do {
        again = false; count = 0;
        await Notifications.cancelAllScheduledNotificationsAsync();
        if (!(await permission(false))) continue;
        await channels();
        const list = plan(useStore.getState(), new Date()).slice(0, LIMITS[Platform.OS === 'ios' ? 'ios' : 'android']);
        for (const n of list) {
          if (again) break;
          await Notifications.scheduleNotificationAsync({
            identifier: n.id,
            content: { title: n.title, body: n.body, sound: FILES[n.sound] ?? false, data: { url: n.url }, ...(n.exact && Platform.OS === 'ios' ? { interruptionLevel: 'timeSensitive' as const } : {}) },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: `${n.exact ? 'alarm' : 'info'}-${n.sound}`, delivery: n.exact ? 'alarmClock' : 'bestEffort' },
          });
          count++;
        }
      } while (again);
      return count;
    } finally { running = null; }
  })();
  return running;
}
export async function scheduledCount() { return supported ? (await Notifications.getAllScheduledNotificationsAsync()).length : 0; }
export async function testNotification(sound: SoundId = 'adhan') {
  if (!(await permission(true))) return false;
  await channels(); const { lang } = useStore.getState().settings;
  await Notifications.scheduleNotificationAsync({ content: { title: 'WIRDAN | Qurana', body: translate(lang, 'التنبيهات تعمل بنجاح', 'Les notifications fonctionnent', 'Notifications are working'), sound: FILES[sound] ?? false }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 5000), channelId: `alarm-${sound}`, delivery: 'alarmClock' } });
  return true;
}
export async function startBackground() {
  if (!supported) return;
  try { if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 12 * 60 }); } catch { /* unavailable on some simulators; opening the app still reschedules */ }
}
export function onOpen(cb: (url: string) => void) {
  if (!supported) return () => {};
  const go = (r: Notifications.NotificationResponse | null) => { const u = r?.notification.request.content.data?.url; if (typeof u === 'string') cb(u); };
  const last = Notifications.getLastNotificationResponse(); if (last) { go(last); Notifications.clearLastNotificationResponse(); }
  const sub = Notifications.addNotificationResponseReceivedListener(go);
  return () => sub.remove();
}

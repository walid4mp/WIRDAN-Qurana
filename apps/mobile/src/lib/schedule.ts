import type { Alarm, Data, SoundId } from './store';
import { translate } from './i18n';
import { PRAYER_NAMES, SALAHS, timesFor } from './prayer';
import { hijri, ramadanInfo } from './hijri';
import { addDays, dayKey, weekday } from './time';

export interface Planned { id: string; at: Date; title: string; body: string; sound: SoundId; exact: boolean; url: string }
/** iOS keeps only the 64 soonest local notifications; Android allows 500 alarms per app. */
export const LIMITS = { ios: 60, android: 400 } as const;

/** Next local-device instant for HH:mm on calendar day offset `n`. */
function localAt(now: Date, n: number, hhmm: string) { const [h, m] = hhmm.split(':').map(Number); return new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, h, m, 0, 0); }

/**
 * Pure planner: turns the saved state into the exact list of notifications to register.
 * Everything is dated (never "repeat daily") because prayer times move every day.
 */
export function plan(d: Pick<Data, 'settings' | 'alarms' | 'khatmas'>, now: Date, days = 14): Planned[] {
  const s = d.settings; const out: Planned[] = [];
  const L = (a: string, f: string, e: string) => translate(s.lang, a, f, e);
  const push = (p: Planned) => { if (+p.at > +now + 1000) out.push(p); };
  const wird = s.notifications && s.wird && d.khatmas.some((k) => !k.completed);
  for (let n = 0; n < days; n++) {
    if (s.location) {
      const key = addDays(dayKey(now, s.location.tz), n); const t = timesFor(key, s.location, s);
      if (s.notifications) {
        for (const p of SALAHS) {
          const c = s.prayers[p]; if (!c.on || isNaN(+t[p])) continue;
          const friday = p === 'dhuhr' && weekday(key) === 5;
          const name = friday ? L('الجمعة', 'Joumou‘a', 'Jumu’ah') : translate(s.lang, ...PRAYER_NAMES[p]);
          push({ id: `p-${key}-${p}`, at: t[p], title: L(`حان وقت صلاة ${name}`, `C’est l’heure de ${name}`, `It is time for ${name}`), body: L(`${s.location.name} – حيّ على الصلاة`, `${s.location.name} – venez à la prière`, `${s.location.name} – come to prayer`), sound: c.sound, exact: true, url: '/adhan?auto=1' });
          if (c.pre > 0) push({ id: `q-${key}-${p}`, at: new Date(+t[p] - c.pre * 6e4), title: L(`${name} بعد ${c.pre} دقيقة`, `${name} dans ${c.pre} min`, `${name} in ${c.pre} min`), body: L('تهيأ للصلاة', 'Préparez-vous à la prière', 'Prepare for prayer'), sound: 'chime', exact: false, url: '/prayer' });
        }
        if (s.adhkarMorning) push({ id: `am-${key}`, at: new Date(+t.sunrise - 20 * 6e4), title: L('أذكار الصباح', 'Adhkar du matin', 'Morning adhkar'), body: L('ابدأ يومك بذكر الله', 'Commencez la journée par le rappel d’Allah', 'Begin your day with the remembrance of Allah'), sound: 'chime', exact: false, url: '/adhkar/morning' });
        if (s.adhkarEvening) push({ id: `pm-${key}`, at: new Date(+t.asr + 45 * 6e4), title: L('أذكار المساء', 'Adhkar du soir', 'Evening adhkar'), body: L('حصّن مساءك بذكر الله', 'Protégez votre soirée par le rappel', 'Guard your evening with remembrance'), sound: 'chime', exact: false, url: '/adhkar/evening' });
        if (s.ramadanAlerts) {
          const r = ramadanInfo(key, s.hijriAdj);
          if (r.active) push({ id: `im-${key}`, at: new Date(+t.imsak - 20 * 6e4), title: L('اقترب الإمساك', 'L’imsak approche', 'Imsak is near'), body: L('بقي 20 دقيقة على الإمساك', 'Encore 20 minutes', '20 minutes left'), sound: 'bell', exact: true, url: '/ramadan' });
          else if (r.daysUntil === 1 && hijri(key, s.hijriAdj).m === 8) push({ id: `rm-${key}`, at: t.maghrib, title: L('رمضان على الأبواب', 'Ramadan arrive', 'Ramadan is arriving'), body: L('ترقّب ثبوت رؤية الهلال في بلدك', 'Suivez l’annonce du croissant dans votre pays', 'Follow the moon-sighting announcement in your country'), sound: 'chime', exact: false, url: '/ramadan' });
        }
      }
      for (const a of d.alarms) if (a.on && a.relative && (!a.days.length || a.days.includes(weekday(key)))) push(alarm(a, `${key}`, new Date(+t[a.relative.prayer] + a.relative.offset * 6e4), L));
    }
    for (const a of d.alarms) if (a.on && !a.relative) { const at = localAt(now, n, a.time); if (!a.days.length || a.days.includes(at.getDay())) push(alarm(a, `${n}`, at, L)); }
    if (wird) push({ id: `w-${n}`, at: localAt(now, n, s.wirdTime), title: L('ورد اليوم', 'Votre wird du jour', 'Today’s wird'), body: L('صفحات قليلة كل يوم تبلغك الختمة', 'Quelques pages par jour mènent à la khatma', 'A few pages a day complete the Quran'), sound: 'chime', exact: false, url: '/khatma' });
    if (s.notifications && s.motivation) push({ id: `m-${n}`, at: localAt(now, n, '12:30'), title: L('خطوة صغيرة اليوم', 'Un petit pas aujourd’hui', 'A small step today'), body: L('أحب الأعمال إلى الله أدومها وإن قلّ', 'Les œuvres les plus aimées d’Allah sont les plus régulières', 'The most beloved deeds to Allah are the most constant'), sound: 'chime', exact: false, url: '/challenges' });
  }
  return out.sort((a, b) => +a.at - +b.at);
}
export const ALARM_NAMES: Record<Alarm['type'], readonly [string, string, string]> = {
  fajr: ['منبه الفجر', 'Réveil du Fajr', 'Fajr alarm'], suhoor: ['منبه السحور', 'Réveil du Suhour', 'Suhoor alarm'], adhkar: ['منبه الأذكار', 'Alarme des adhkar', 'Adhkar alarm'], quran: ['منبه القرآن', 'Alarme du Coran', 'Quran alarm'], custom: ['منبه', 'Alarme', 'Alarm'],
};
function alarm(a: Alarm, k: string, at: Date, L: (a: string, b: string, c: string) => string): Planned {
  return { id: `a-${a.id}-${k}`, at, title: a.label || L(...ALARM_NAMES[a.type]), body: { fajr: L('الصلاة خير من النوم', 'La prière vaut mieux que le sommeil', 'Prayer is better than sleep'), suhoor: L('تسحّروا فإن في السحور بركة', 'Le suhour est une bénédiction', 'There is blessing in suhoor'), adhkar: L('حان وقت أذكارك', 'C’est l’heure de vos adhkar', 'Time for your adhkar'), quran: L('موعدك مع القرآن', 'Votre rendez-vous avec le Coran', 'Your time with the Quran'), custom: ' ' }[a.type], sound: a.sound, exact: true, url: { fajr: '/prayer', suhoor: '/ramadan', adhkar: '/adhkar', quran: '/quran', custom: '/alarms' }[a.type] };
}

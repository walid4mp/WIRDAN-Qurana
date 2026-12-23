import type { Data } from './store';
import type { Tri } from './i18n';
export interface Challenge { id: string; icon: string; days: number; title: Tri; desc: Tri; weekly?: number; ramadan?: boolean }
export const BUILTIN: Challenge[] = [
  { id: 'prayers', icon: 'mosque', days: 30, title: ['المحافظة على الصلوات', 'Assiduité aux prières', 'Guard the prayers'], desc: ['صلِّ الصلوات الخمس في وقتها كل يوم', 'Accomplir les cinq prières à l’heure chaque jour', 'Pray the five prayers on time every day'] },
  { id: 'quran', icon: 'book-open-variant', days: 21, title: ['قراءة القرآن يومياً', 'Coran chaque jour', 'Daily Quran'], desc: ['اقرأ ولو صفحة واحدة كل يوم', 'Lire au moins une page par jour', 'Read at least one page a day'] },
  { id: 'khatma', icon: 'progress-check', days: 30, title: ['ختمة في شهر', 'Khatma en un mois', 'Khatma in a month'], desc: ['عشرون صفحة يومياً تختم بها القرآن', 'Environ vingt pages par jour', 'About twenty pages a day completes the Quran'] },
  { id: 'adhkar', icon: 'hands-pray', days: 21, title: ['أذكار الصباح والمساء', 'Adhkar matin et soir', 'Morning & evening adhkar'], desc: ['حافظ على أذكار طرفي النهار', 'Réciter les adhkar aux deux extrémités du jour', 'Keep the adhkar at both ends of the day'] },
  { id: 'surah', icon: 'head-heart', days: 14, title: ['حفظ سورة', 'Mémoriser une sourate', 'Memorise a surah'], desc: ['اختر سورة واحفظ منها كل يوم ثم راجعها', 'Choisir une sourate, en apprendre un peu chaque jour', 'Pick a surah; learn a little and review daily'] },
  { id: 'hadith', icon: 'format-quote-close', days: 10, title: ['حفظ عشرة أحاديث', 'Mémoriser dix hadiths', 'Memorise ten hadiths'], desc: ['احفظ حديثاً قصيراً صحيحاً كل يوم من صفحة «الحديث»', 'Un court hadith authentique par jour', 'Learn one short authentic hadith a day'] },
  { id: 'sadaqa', icon: 'hand-heart', days: 7, title: ['أسبوع الصدقة', 'Semaine de l’aumône', 'Week of charity'], desc: ['تصدّق كل يوم ولو بالقليل، وتبسّمك صدقة', 'Donner chaque jour, même peu', 'Give every day, even a little'] },
  { id: 'qiyam', icon: 'weather-night', days: 10, title: ['قيام الليل', 'Prière de nuit', 'Night prayer'], desc: ['صلِّ ركعتين من الليل ثم أوتر', 'Deux rak‘as la nuit puis le witr', 'Two rak’ahs at night, then witr'] },
  { id: 'friday', icon: 'calendar-star', days: 4, weekly: 5, title: ['سنن الجمعة', 'Sunnas du vendredi', 'Friday sunnahs'], desc: ['الغسل، والتبكير، وسورة الكهف، والإكثار من الصلاة على النبي ﷺ', 'Ghusl, venir tôt, Al-Kahf et prier sur le Prophète ﷺ', 'Ghusl, going early, Al-Kahf and salawat on the Prophet ﷺ'] },
  { id: 'ramadan-quran', icon: 'moon-waning-crescent', days: 29, ramadan: true, title: ['ختمة رمضان', 'Khatma du Ramadan', 'Ramadan khatma'], desc: ['جزء كل يوم من رمضان', 'Un juz chaque jour de Ramadan', 'One juz each day of Ramadan'] },
  { id: 'ramadan-taraweeh', icon: 'star-crescent', days: 29, ramadan: true, title: ['صلاة التراويح', 'Tarawih', 'Taraweeh'], desc: ['حافظ على التراويح طوال الشهر', 'Assiduité aux tarawih tout le mois', 'Keep up taraweeh through the month'] },
];
/** Challenges that the app can verify from what the user already logs elsewhere. */
export function autoDone(id: string, d: Pick<Data, 'prayerLog' | 'pagesLog'>, day: string): boolean {
  if (id === 'prayers') return Object.keys(d.prayerLog[day] ?? {}).length === 5;
  if (id === 'quran') return (d.pagesLog[day] ?? 0) >= 1;
  if (id === 'khatma') return (d.pagesLog[day] ?? 0) >= 20;
  return false;
}
export interface Achievement { id: string; icon: string; title: Tri; desc: Tri; test: (d: Data, streak: number, level: number) => boolean }
const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', icon: 'foot-print', title: ['الخطوة الأولى', 'Premier pas', 'First step'], desc: ['أول نشاط في التطبيق', 'Première activité', 'Your first activity'], test: (d) => d.xp > 0 },
  { id: 'week', icon: 'fire', title: ['أسبوع مستمر', 'Une semaine', 'One week'], desc: ['7 أيام متتالية', '7 jours d’affilée', '7 days in a row'], test: (_, s) => s >= 7 },
  { id: 'month', icon: 'fire-circle', title: ['شهر من الثبات', 'Un mois', 'One month'], desc: ['30 يوماً متتالياً', '30 jours d’affilée', '30 days in a row'], test: (_, s) => s >= 30 },
  { id: 'fiveday', icon: 'mosque', title: ['يوم كامل', 'Journée complète', 'Full day'], desc: ['تسجيل الصلوات الخمس في يوم', 'Cinq prières notées en un jour', 'All five prayers logged in a day'], test: (d) => Object.values(d.prayerLog).some((x) => Object.keys(x).length === 5) },
  { id: 'khatma', icon: 'book-check', title: ['خاتم', 'Khatma accomplie', 'Khatma completed'], desc: ['إتمام ختمة', 'Terminer une khatma', 'Complete a khatma'], test: (d) => d.khatmas.some((k) => k.completed) },
  { id: 'pages100', icon: 'book-open-page-variant', title: ['مئة صفحة', 'Cent pages', 'Hundred pages'], desc: ['قراءة 100 صفحة', 'Lire 100 pages', 'Read 100 pages'], test: (d) => sum(d.pagesLog) >= 100 },
  { id: 'dhikr100', icon: 'hands-pray', title: ['ذاكر', 'Assidu au dhikr', 'Devoted to dhikr'], desc: ['إتمام 100 ذكر', '100 adhkar accomplis', 'Complete 100 adhkar'], test: (d) => Object.keys(d.xpKeys).filter((k) => k.startsWith('dhikr:')).length >= 100 },
  { id: 'quiz50', icon: 'school', title: ['طالب علم', 'Étudiant', 'Seeker of knowledge'], desc: ['50 إجابة صحيحة', '50 bonnes réponses', '50 correct answers'], test: (d) => d.quiz.correct >= 50 },
  { id: 'exams', icon: 'certificate', title: ['مجتاز', 'Reçu', 'Graduate'], desc: ['اجتياز اختبار نهائي', 'Réussir un examen final', 'Pass a final exam'], test: (d) => Object.values(d.quiz.exams).some((s) => s >= 70) },
  { id: 'challenge', icon: 'trophy', title: ['صاحب همّة', 'Déterminé', 'Determined'], desc: ['إكمال تحدٍّ', 'Terminer un défi', 'Complete a challenge'], test: (d) => Object.values(d.challenges).some((c) => c.completed) },
  { id: 'level10', icon: 'medal', title: ['المستوى العاشر', 'Niveau 10', 'Level 10'], desc: ['بلوغ المستوى 10', 'Atteindre le niveau 10', 'Reach level 10'], test: (_, __, l) => l >= 10 },
  { id: 'ramadan', icon: 'moon-waning-crescent', title: ['شهر الصيام', 'Mois du jeûne', 'Month of fasting'], desc: ['تسجيل 25 يوم صيام', '25 jours de jeûne notés', 'Log 25 fasting days'], test: (d) => Object.values(d.fasting).filter((x) => x === 'fasted').length >= 25 },
];

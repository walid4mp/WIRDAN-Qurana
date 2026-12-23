import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AdSlot } from '../../ads';
import { useSession } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { useRemote } from '../../lib/remote';
import { levelOf, useStore } from '../../lib/store';
import { Logo } from '../../ui/art';
import { Group, Icon, Press, Row, Screen, T } from '../../ui/kit';
import { InboxButton } from '../../ui/content';
import { useTheme } from '../../ui/theme';
export default function More() {
  const { L, N, rtl } = useI18n(); const r = useRouter(); const t = useTheme(); const user = useSession((s) => s.user); const xp = useStore((s) => s.xp); const articles = useRemote((s) => s.articles.length); const row = (u: string, i: string, n: string, last?: boolean, sub?: string) => <Row key={u} icon={i} title={n} sub={sub} last={last} onPress={() => r.push(u as '/')} />;
  return <Screen back={false} title={L('المزيد', 'Plus', 'More')} right={<InboxButton />}><Press role="link" label={L('الحساب', 'Compte', 'Account')} onPress={() => r.push('/account')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Logo size={58} bg={t.dark ? '#143B2F' : '#0A3B2E'} /><View style={{ flex: 1 }}><T v="h2">{user?.name ?? L('ضيف', 'Invité', 'Guest')}</T><T v="small" c="soft">{user ? user.email : L('بياناتك محفوظة على هذا الجهاز', 'Données enregistrées sur cet appareil', 'Your data is saved on this device')}</T><T v="smallM" c="goldInk">{N(`${L('المستوى', 'Niveau', 'Level')} ${levelOf(xp).level}`)}</T></View><Icon n={rtl ? 'chevron-left' : 'chevron-right'} c="faint" /></Press>
    <Group title={L('عبادة', 'Adoration', 'Worship')}>{row('/khatma', 'book-check-outline', L('الختمة', 'Khatma', 'Khatma'))}{row('/ramadan', 'moon-waning-crescent', L('رمضان', 'Ramadan', 'Ramadan'))}{row('/qibla', 'compass-outline', L('القبلة', 'Qibla', 'Qibla'))}{row('/timetable', 'calendar-month-outline', L('جدول المواقيت', 'Tableau des horaires', 'Timetable'), true)}</Group>
    <Group title={L('تعلّم وتحدَّ نفسك', 'Apprendre et progresser', 'Learn and grow')}>{row('/quiz', 'help-circle-outline', L('المسابقات', 'Quiz', 'Quiz'))}{row('/challenges', 'trophy-outline', L('التحديات', 'Défis', 'Challenges'))}{row('/progress', 'chart-line', L('الإحصاءات والأوسمة', 'Statistiques et badges', 'Stats and badges'))}{row('/hadith', 'format-quote-close', L('أحاديث صحيحة', 'Hadiths authentiques', 'Authentic hadith'))}{articles ? row('/articles', 'newspaper-variant-outline', L('مقالات', 'Articles', 'Articles')) : null}{row('/gallery', 'image-multiple-outline', L('المعرض الإسلامي', 'Galerie islamique', 'Islamic gallery'), true)}</Group>
    <Group title={L('يومك', 'Au quotidien', 'Everyday')}>{row('/weather', 'weather-partly-cloudy', L('الطقس', 'Météo', 'Weather'))}{row('/alarms', 'alarm', L('المنبهات', 'Alarmes', 'Alarms'))}{row('/notifications', 'bell-cog-outline', L('التنبيهات', 'Notifications', 'Notifications'))}{row('/settings', 'cog-outline', L('الإعدادات', 'Réglages', 'Settings'), true)}</Group>
    <Group title={L('عن التطبيق', 'À propos', 'About')}>{row('/legal/sources', 'book-information-variant', L('المصادر والمراجع', 'Sources et références', 'Sources and references'))}{row('/legal/privacy', 'shield-lock-outline', L('سياسة الخصوصية', 'Confidentialité', 'Privacy policy'))}{row('/legal/terms', 'file-document-outline', L('شروط الاستخدام', 'Conditions d’utilisation', 'Terms of use'), true)}</Group><T v="small" c="soft" center>{N('WIRDAN | Qurana 1.0.0')}</T><AdSlot placement="more_bottom" /></Screen>;
}

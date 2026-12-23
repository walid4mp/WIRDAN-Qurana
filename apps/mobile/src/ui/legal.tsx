import { useRouter } from 'expo-router';
import { useI18n } from '../lib/i18n';
import { openPage, VERSION, type Page } from '../lib/links';
import { Group, Icon, Row, T, toast } from './kit';
/** Opens an official page; if no browser can, the privacy policy and terms still open from the copy inside the app. */
export function useOpenPage() {
  const { L, lang } = useI18n(); const r = useRouter();
  return async (p: Page) => { if (await openPage(p, lang)) return; if (p === 'privacy' || p === 'terms') r.push(`/legal/${p}`); else toast(L('تعذّر فتح الصفحة. زر whsto.com من متصفحك.', 'Impossible d’ouvrir la page. Visitez whsto.com dans votre navigateur.', 'Could not open the page. Visit whsto.com in your browser.')); };
}
export function LegalGroup({ about = true }: { about?: boolean }) {
  const { L, N } = useI18n(); const r = useRouter(); const open = useOpenPage(); const out = <Icon n="open-in-new" s={18} c="faint" />;
  const web = (p: Page, icon: string, title: string) => <Row icon={icon} title={title} right={out} chevron={false} onPress={() => void open(p)} />;
  return <Group title={L('حول التطبيق والقانونية', 'À propos et mentions légales', 'About and legal')}>
    {web('privacy', 'shield-lock-outline', L('سياسة الخصوصية', 'Politique de confidentialité', 'Privacy policy'))}
    {web('terms', 'file-document-outline', L('شروط الاستخدام', 'Conditions d’utilisation', 'Terms of use'))}
    {web('delete-account', 'account-remove-outline', L('حذف الحساب والبيانات', 'Supprimer le compte et les données', 'Delete account and data'))}
    {web('support', 'lifebuoy', L('التواصل والدعم', 'Contact et assistance', 'Contact and support'))}
    {web('whsto', 'web', L('الموقع الرسمي WHSTO', 'Site officiel WHSTO', 'Official website WHSTO'))}
    <Row icon="book-information-variant" title={L('المصادر والمراجع', 'Sources et références', 'Sources and references')} onPress={() => r.push('/legal/sources')} />
    {about ? <Row icon="information-outline" title={L('حول WIRDAN | Qurana', 'À propos de WIRDAN | Qurana', 'About WIRDAN | Qurana')} onPress={() => r.push('/about')} /> : null}
    <Row last icon="tag-outline" title={L('إصدار التطبيق', 'Version de l’application', 'App version')} right={<T c="soft">{N(VERSION)}</T>} /></Group>;
}

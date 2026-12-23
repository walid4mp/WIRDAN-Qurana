import { useRouter } from 'expo-router';
import { useI18n } from '../lib/i18n';
import { Btn, Empty, Screen } from '../ui/kit';
export default function NotFound() { const { L } = useI18n(); const r = useRouter(); return <Screen title="WIRDAN | Qurana"><Empty icon="map-marker-question-outline" title={L('هذه الصفحة غير موجودة', 'Cette page n’existe pas', 'This page does not exist')} action={<Btn title={L('الصفحة الرئيسية', 'Accueil', 'Go home')} onPress={() => r.replace('/')} />} /></Screen>; }

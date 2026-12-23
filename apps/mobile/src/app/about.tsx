import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { BUILD, VERSION } from '../lib/links';
import { Logo } from '../ui/art';
import { Btn, Screen, T } from '../ui/kit';
import { LegalGroup, useOpenPage } from '../ui/legal';
export default function About() {
  const { L, N } = useI18n(); const open = useOpenPage();
  return <Screen title={L('حول التطبيق', 'À propos', 'About')}>
    <View style={{ alignItems: 'center', gap: 6 }}><Logo size={104} /><T v="title" center style={{ marginTop: 10 }}>{N('WIRDAN | Qurana')}</T><T v="h3" c="goldInk" center>{L('كل يوم أقرب إلى الله', 'Chaque jour plus proche d’Allah', 'Closer to Allah every day')}</T>
      <T c="soft" center>{N(`${L('الإصدار', 'Version', 'Version')} ${VERSION}${BUILD ? ` (${BUILD})` : ''}`)}</T></View>
    <T center>{L('تطبيق إسلامي مجاني يجمع الصلاة والورد والأذكار في مكان واحد. من تطوير WHSTO.', 'Une application islamique gratuite qui réunit prière, wird et adhkar. Développée par WHSTO.', 'A free Islamic app that brings prayer, daily reading and adhkar together. Developed by WHSTO.')}</T>
    <Btn kind="soft" icon="web" title={L('صفحة التطبيق الرسمية', 'Page officielle de l’application', 'Official app page')} onPress={() => void open('app')} />
    <LegalGroup about={false} />
    <T v="small" c="soft" center>{N(L('© 2026 WHSTO. جميع الحقوق محفوظة. النصوص والتلاوات لأصحابها كما في صفحة المصادر.', '© 2026 WHSTO. Tous droits réservés. Textes et récitations appartiennent à leurs ayants droit, voir les sources.', '© 2026 WHSTO. All rights reserved. Texts and recitations belong to their owners, as listed under sources.'))}</T></Screen>;
}

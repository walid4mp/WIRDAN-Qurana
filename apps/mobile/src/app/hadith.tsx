import { View } from 'react-native';
import { HADITH, hadithRef } from '../lib/adhkar';
import { useI18n } from '../lib/i18n';
import { useShare } from '../ui/content';
import { Ar, IconBtn, Note, Screen, st, T } from '../ui/kit';
import { useTheme } from '../ui/theme';
export default function HadithScreen() { const { L, lang } = useI18n(); const { share } = useShare(); const t = useTheme();
  return <Screen title={L('أحاديث صحيحة', 'Hadiths authentiques', 'Authentic hadith')} gap={0}><Note>{L('أحاديث قصيرة مختارة من صحيحي البخاري ومسلم مع أرقامها.', 'Courts hadiths des deux Sahih, avec leur numéro. Traduction en anglais.', 'Short hadith from the two Sahihs with their numbers.')}</Note>{HADITH.map((h) => <View key={h.id} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: t.line, gap: 4 }}><Ar>{h.ar}</Ar>{lang !== 'ar' ? <T c="soft">{h.en}</T> : null}<View style={st.between}><T v="smallM" c="goldInk">{hadithRef(h, lang)}</T><IconBtn n="share-variant-outline" s={20} c="soft" label={L('مشاركة الحديث', 'Partager le hadith', 'Share hadith')} onPress={() => share(`${h.ar}\n${hadithRef(h, 'ar')}`)} /></View></View>)}</Screen>; }

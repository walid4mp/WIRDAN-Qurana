import { Tabs } from 'expo-router';
import { useI18n } from '../../lib/i18n';
import { Icon } from '../../ui/kit';
import { F, useTheme } from '../../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const t = useTheme(); const { L } = useI18n(); const ins = useSafeAreaInsets();
  const tab = (name: string, title: string, icon: string, on: string) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ focused, color }) => <Icon n={focused ? on : icon} s={25} c={color as string} /> }} />;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.primary, tabBarInactiveTintColor: t.faint, tabBarLabelPosition: 'below-icon', tabBarLabelStyle: { fontFamily: F.medium, fontSize: 11, lineHeight: 17 }, tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line, height: 58 + ins.bottom, paddingTop: 4 }, sceneStyle: { backgroundColor: t.bg } }}>
    {tab('index', L('الرئيسية', 'Accueil', 'Home'), 'home-variant-outline', 'home-variant')}{tab('quran', L('القرآن', 'Coran', 'Quran'), 'book-open-page-variant-outline', 'book-open-page-variant')}{tab('adhkar', L('الأذكار', 'Adhkar', 'Adhkar'), 'hands-pray', 'hands-pray')}{tab('prayer', L('الصلاة', 'Prière', 'Prayer'), 'mosque-outline', 'mosque')}{tab('more', L('المزيد', 'Plus', 'More'), 'view-grid-outline', 'view-grid')}
  </Tabs>;
}

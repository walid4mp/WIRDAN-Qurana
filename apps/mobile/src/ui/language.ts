import { reloadAppAsync } from 'expo';
import { I18nManager, Platform } from 'react-native';
import type { Lang } from '../lib/i18n';
import { useStore } from '../lib/store';
/** Native views mirror only after a reload, so a change of direction restarts the interface once. */
export function changeLanguage(lang: Lang) {
  useStore.getState().setSettings({ lang, ...(lang !== 'ar' ? { translation: lang } : {}) });
  if (Platform.OS === 'web') return; const rtl = lang === 'ar'; if (I18nManager.isRTL === rtl) return;
  I18nManager.allowRTL(rtl); I18nManager.forceRTL(rtl); setTimeout(() => { reloadAppAsync('language').catch(() => {}); }, 400);
}

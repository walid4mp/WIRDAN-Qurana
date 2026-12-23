import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';
import type { Lang } from './i18n';

/** The official pages, one set per language: Arabic at the root, /en and /fr beside it. */
const SITE = 'https://whsto.com';
export type Page = 'app' | 'privacy' | 'terms' | 'delete-account' | 'support' | 'whsto';
export const pageUrl = (p: Page, lang: Lang) => `${SITE}${lang === 'ar' ? '' : `/${lang}`}/${p === 'whsto' ? '' : `apps/wirdan/${p === 'app' ? '' : `${p}/`}`}`;
/** Only our own site over HTTPS is ever opened from here. */
export function trusted(url: string) { try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'whsto.com' && !u.username && !u.password && !u.port; } catch { return false; } }
/** Opens an official page in Custom Tabs (Safari sheet on iOS), or in the default browser when neither exists. False = nothing could open it. */
export async function openPage(p: Page, lang: Lang): Promise<boolean> {
  const url = pageUrl(p, lang); if (!trusted(url)) return false;
  if (Platform.OS === 'web') { window.open(url, '_blank', 'noopener,noreferrer'); return true; }
  try { await WebBrowser.openBrowserAsync(url, { toolbarColor: '#0A3B2E', controlsColor: '#D9B563', showTitle: true, enableBarCollapsing: true }); return true; }
  catch { try { await Linking.openURL(url); return true; } catch { return false; } }
}
export const VERSION = Constants.expoConfig?.version ?? '';
export const BUILD = Platform.OS === 'ios' ? Constants.expoConfig?.ios?.buildNumber : Constants.expoConfig?.android?.versionCode;

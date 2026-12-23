import { useMemo } from 'react';
import { Platform } from 'react-native';
import { useStore } from './store';

export type Lang = 'ar' | 'fr' | 'en';
/** Arabic, French, English – every UI string carries its three languages, so none can be missing. */
export type Tri = readonly [ar: string, fr: string, en: string];
const IDX: Record<Lang, 0 | 1 | 2> = { ar: 0, fr: 1, en: 2 };

/** Overrides published from the admin dashboard, keyed by the English source string. */
let overrides: Record<string, Partial<Record<Lang, string>>> = {};
export const setTranslationOverrides = (o: typeof overrides) => { overrides = o; };

export function translate(lang: Lang, ar: string, fr: string, en: string) {
  return overrides[en]?.[lang] || [ar, fr, en][IDX[lang]];
}
export const pick = (lang: Lang, t: readonly string[]) => t[IDX[lang]];

const EASTERN = '٠١٢٣٤٥٦٧٨٩';
export function digits(v: string | number, lang: Lang, eastern: boolean) {
  const s = String(v);
  return lang === 'ar' && eastern ? s.replace(/\d/g, (d) => EASTERN[+d]) : s;
}

/**
 * Native text engines resolve 'left' to the start edge once the layout direction is RTL;
 * the browser does not, so web asks for 'start' explicitly.
 */
export const START = (Platform.OS === 'web' ? 'start' : 'left') as 'left';

export function useI18n() {
  const lang = useStore((s) => s.settings.lang);
  const eastern = useStore((s) => s.settings.easternDigits);
  return useMemo(() => ({
    lang,
    rtl: lang === 'ar',
    L: (ar: string, fr: string, en: string) => translate(lang, ar, fr, en),
    P: (t: readonly string[]) => pick(lang, t),
    N: (v: string | number) => digits(v, lang, eastern),
  }), [lang, eastern]);
}

import info from '../data/riwayat.json';
import sums from '../data/checksums.json';
import type { Lang } from './i18n';

export type Riwaya = 'hafs' | 'warsh';
export const RIWAYAT: Riwaya[] = ['warsh', 'hafs'];
const IX = { ar: 0, fr: 1, en: 2 } as const;
export const riwayaName = (r: Riwaya, lang: Lang) => info[r].name[IX[lang]];
export const riwayaInfo = (r: Riwaya) => info[r];
/** Fingerprint of the text inside this very build; an approval is only valid for the text it was given for. */
export const textSum = (r: Riwaya) => (sums as Record<string, string>)[info[r].file];

/** Countries where the mushaf is customarily read in Warsh. Editors can change the list from the panel. */
export const WARSH_COUNTRIES: string[] = info.warsh.countries;
let countries = WARSH_COUNTRIES;
export const setWarshCountries = (c?: string[]) => { countries = c ?? WARSH_COUNTRIES; };
export const defaultRiwaya = (country?: string | null): Riwaya => (country && countries.includes(country.toUpperCase()) ? 'warsh' : 'hafs');

export interface RiwayaSettings { riwaya: Riwaya; riwayaAuto: boolean; riwayaApproved: string }
/** Test builds show a text that still waits for approval, so that a specialist can review it on a phone. Store builds never set this. */
export const PREVIEW = process.env.EXPO_PUBLIC_RIWAYA_PREVIEW === '1';
export const isApproved = (r: Riwaya, s: Pick<RiwayaSettings, 'riwayaApproved'>) => info[r].approved || (r !== 'hafs' && s.riwayaApproved === textSum(r));
export const isAvailable = (r: Riwaya, s: Pick<RiwayaSettings, 'riwayaApproved'>) => isApproved(r, s) || PREVIEW;
/** The riwaya in use. Anything not available falls back to Hafs, never to a mixture. */
export const activeRiwaya = (s: RiwayaSettings): Riwaya => (isAvailable(s.riwaya, s) ? s.riwaya : 'hafs');

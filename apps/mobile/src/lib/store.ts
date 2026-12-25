import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCalendars, getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Lang } from './i18n';
import { convertPages, mushafOf } from './mushaf';
import type { Loc, MethodId, PrayerSettings, Salah } from './prayer';
import { activeRiwaya, type Riwaya, type RiwayaSettings } from './riwaya';
import { addDays, dayKey, diffDays } from './time';

export type SoundId = 'adhan' | 'takbir' | 'default' | 'chime' | 'bell' | 'dawn' | 'silent';
export interface PrayerNotif { on: boolean; pre: number; sound: SoundId }
export interface Settings extends PrayerSettings, RiwayaSettings {
  /** Country for which the reader has already answered the riwaya suggestion. */
  riwayaAsked: string; reciterWarsh: string;
  lang: Lang; theme: 'system' | 'light' | 'dark'; easternDigits: boolean; h12: boolean;
  location: Loc | null; notifications: boolean; prayers: Record<Salah, PrayerNotif>;
  adhkarMorning: boolean; adhkarEvening: boolean; wird: boolean; wirdTime: string; motivation: boolean; ramadanAlerts: boolean;
  adhan: string; adhanAuto: boolean; reciter: string; rate: number; quranFont: number; readerMode: 'page' | 'verses'; readerNight: boolean; showTranslation: boolean; translation: 'fr' | 'en'; showTranslit: boolean;
  personalizedAds: boolean | null; haptics: boolean; fitrValue: string; fitrCurrency: string;
}
export type AlarmType = 'fajr' | 'suhoor' | 'adhkar' | 'quran' | 'custom';
export interface Alarm { id: string; type: AlarmType; label: string; on: boolean; sound: SoundId; time: string; relative: { prayer: Salah; offset: number } | null; days: number[] }
export interface Khatma { id: string; name: string; days: number; start: string; read: number; log: Record<string, number>; completed: string | null;
  /** Mushaf whose pages are counted; absent in data from before Warsh existed, which was Hafs. `back` restores the exact page on return. */
  riwaya?: Riwaya; back?: { riwaya: Riwaya; read: number; at: number } }
/** `ayah` is the common (Hafs) index; `w` is the exact Warsh verse when it was saved in that mushaf. */
export interface Place { ayah: number; at: string; w?: number }
export interface CustomChallenge { id: string; title: string; days: number; created: string }
export interface ActiveChallenge { start: string; log: Record<string, true>; completed: string | null }
export interface GalleryCard { id: string; ayah: number; design: number; created: string }

export interface Data {
  settings: Settings; onboarded: boolean; alarms: Alarm[];
  lastRead: Place | null; bookmarks: Place[]; khatmas: Khatma[];
  adhkar: Record<string, Record<string, number>>; adhkarFav: string[];
  prayerLog: Record<string, Partial<Record<Salah, true>>>; fasting: Record<string, 'fasted' | 'missed'>; taraweeh: Record<string, true>;
  quiz: { answered: number; correct: number; exams: Record<string, number>; daily: Record<string, number>; weekly: Record<string, number>; seen: string[] };
  challenges: Record<string, ActiveChallenge>; customChallenges: CustomChallenge[]; ramadanTasks: Record<string, true>;
  xp: number; xpLog: Record<string, number>; xpKeys: Record<string, true>; achievements: Record<string, string>;
  goals: { pages: number; adhkar: number; quiz: number }; pagesLog: Record<string, number>; cards: GalleryCard[]; readInbox: string[];
}
const pn = (): PrayerNotif => ({ on: true, pre: 0, sound: 'adhan' });
const loc = (() => { try { return getLocales()[0]; } catch { return null; } })();
const h24 = (() => { try { return getCalendars()[0]?.uses24hourClock ?? true; } catch { return true; } })();
const lc = loc?.languageCode;
export const DEFAULT_ALARMS: Alarm[] = [
  { id: 'fajr', type: 'fajr', label: '', on: false, sound: 'dawn', time: '05:00', relative: { prayer: 'fajr', offset: 0 }, days: [] },
  { id: 'suhoor', type: 'suhoor', label: '', on: false, sound: 'bell', time: '04:00', relative: { prayer: 'fajr', offset: -45 }, days: [] },
  { id: 'adhkar', type: 'adhkar', label: '', on: false, sound: 'chime', time: '06:30', relative: null, days: [] },
  { id: 'quran', type: 'quran', label: '', on: false, sound: 'chime', time: '20:30', relative: null, days: [] },
];
export const initialData = (): Data => ({
  settings: {
    lang: lc === 'ar' || lc === 'fr' || lc === 'en' ? lc : 'ar', theme: 'system', easternDigits: false, h12: !h24, location: null,
    method: 'MuslimWorldLeague' as MethodId, madhab: 'shafi', highLat: 'auto', adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, hijriAdj: 0, customFajr: 18, customIsha: 17,
    notifications: false, prayers: { fajr: pn(), dhuhr: pn(), asr: pn(), maghrib: pn(), isha: pn() },
    adhkarMorning: true, adhkarEvening: true, wird: true, wirdTime: '20:00', motivation: false, ramadanAlerts: true,
    riwaya: 'hafs', riwayaAuto: true, riwayaApproved: '', riwayaAsked: '', reciterWarsh: 'warsh/warsh_yassin_al_jazaery_64kbps', adhan: 'local', adhanAuto: true, reciter: 'Alafasy_128kbps', rate: 1, quranFont: 28, readerMode: 'page', readerNight: false, showTranslation: false, translation: lc === 'en' ? 'en' : 'fr', showTranslit: true,
    personalizedAds: null, haptics: true, fitrValue: '', fitrCurrency: '',
  },
  onboarded: false, alarms: DEFAULT_ALARMS, lastRead: null, bookmarks: [], khatmas: [], adhkar: {}, adhkarFav: [], prayerLog: {}, fasting: {}, taraweeh: {},
  quiz: { answered: 0, correct: 0, exams: {}, daily: {}, weekly: {}, seen: [] }, challenges: {}, customChallenges: [], ramadanTasks: {},
  xp: 0, xpLog: {}, xpKeys: {}, achievements: {}, goals: { pages: 4, adhkar: 10, quiz: 5 }, pagesLog: {}, cards: [], readInbox: [],
});

export interface Actions {
  set: (p: Partial<Data>) => void; setSettings: (p: Partial<Settings>) => void;
  /** Awards XP once per key, so repeating a tap can never inflate progress. */
  award: (key: string, amount: number) => void;
  replaceAll: (d: Data) => void; reset: () => void;
  countDhikr: (id: string, target: number) => void; resetDhikr: (id: string) => void; toggleFavDhikr: (id: string) => void;
  togglePrayer: (day: string, p: Salah) => void; toggleBookmark: (p: Omit<Place, 'at'>) => void; setLastRead: (p: Omit<Place, 'at'>) => void;
  /** Changes the mushaf. Bookmarks and logs stay; running khatmas move to the matching page. */
  setRiwaya: (r: Riwaya, chosen?: boolean) => void; alignKhatmas: () => void;
  addKhatma: (name: string, days: number) => void; logKhatma: (id: string, pages: number) => void; removeKhatma: (id: string) => void;
  startChallenge: (id: string) => void; checkChallenge: (id: string, day: string, total: number) => void; stopChallenge: (id: string) => void;
}
export type Store = Data & Actions;
/** Moves running khatmas to the pages of the mushaf in use; finished ones keep the mushaf they were read in. */
export function alignKhatma(k: Khatma, to: Riwaya): Khatma {
  const from = k.riwaya ?? 'hafs'; if (k.completed || from === to) return k;
  const read = k.back?.riwaya === to && k.back.at === k.read ? k.back.read : convertPages(k.read, from, to);
  return { ...k, riwaya: to, read, back: { riwaya: from, read: k.read, at: read } };
}
/** Version 1 announced prayers with the phone's own tone and had no adhan on the device. Tones chosen on purpose are kept. */
export function upgrade(saved: unknown, from: number): Store {
  const d = saved as Partial<Data>; const s = d?.settings; if (from >= 2 || !s) return d as Store; // version 3 only adds fields, and Hafs stays the mushaf of everyone who already reads in it
  const prayers = s.prayers && Object.fromEntries(Object.entries(s.prayers).map(([k, v]) => [k, v.sound === 'default' ? { ...v, sound: 'adhan' } : v]));
  return { ...d, settings: { ...s, ...(prayers ? { prayers } : {}), adhan: s.adhan === 'a1' ? 'local' : s.adhan } } as Store;
}
const warshIndex = (p: Omit<Place, 'at'>) => { const v = mushafOf('warsh').fromHafs(p.ayah); return p.w !== undefined && v.includes(p.w) ? p.w : v[0]; };
/** Where a saved place is in the given mushaf, and the reverse. */
export const placeIndex = (r: Riwaya, p: Omit<Place, 'at'>) => (r === 'warsh' ? warshIndex(p) : p.ayah);
export const placeAt = (r: Riwaya, i: number): Omit<Place, 'at'> => (r === 'warsh' ? { ayah: mushafOf('warsh').toHafs(i)[0], w: i } : { ayah: i });
/** The same verse as shown in the mushaf in use: two saved Hafs verses may be one Warsh verse, and the reverse. */
export function samePlace(a: Omit<Place, 'at'>, b: Omit<Place, 'at'>): boolean { return activeRiwaya(useStore.getState().settings) === 'warsh' ? warshIndex(a) === warshIndex(b) : a.ayah === b.ayah; }
/** "Today" follows the chosen city, so every daily log agrees with the prayer times on screen. */
export const todayKey = (): string => dayKey(new Date(), useStore.getState().settings.location?.tz);
export const TOTAL_PAGES = 604;

export const useStore = create<Store>()(persist((set, get) => ({
  ...initialData(),
  set: (p) => set(p),
  setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
  award: (key, amount) => set((s) => {
    if (s.xpKeys[key]) return s;
    const t = todayKey();
    return { xp: s.xp + amount, xpKeys: { ...s.xpKeys, [key]: true }, xpLog: { ...s.xpLog, [t]: (s.xpLog[t] ?? 0) + amount } };
  }),
  replaceAll: (d) => set(d),
  reset: () => set({ ...initialData(), onboarded: true }),
  countDhikr: (id, target) => {
    const t = todayKey(); const day = get().adhkar[t] ?? {}; const n = Math.min(target, (day[id] ?? 0) + 1);
    set((s) => ({ adhkar: { ...s.adhkar, [t]: { ...day, [id]: n } } }));
    if (n === target) get().award(`dhikr:${t}:${id}`, 2);
  },
  resetDhikr: (id) => { const t = todayKey(); set((s) => { const d = { ...(s.adhkar[t] ?? {}) }; delete d[id]; return { adhkar: { ...s.adhkar, [t]: d } }; }); },
  toggleFavDhikr: (id) => set((s) => ({ adhkarFav: s.adhkarFav.includes(id) ? s.adhkarFav.filter((x) => x !== id) : [id, ...s.adhkarFav] })),
  togglePrayer: (day, p) => {
    const d = { ...(get().prayerLog[day] ?? {}) };
    if (d[p]) delete d[p]; else { d[p] = true; get().award(`prayer:${day}:${p}`, 5); }
    set((s) => ({ prayerLog: { ...s.prayerLog, [day]: d } }));
  },
  toggleBookmark: (p) => set((s) => ({ bookmarks: s.bookmarks.some((b) => samePlace(b, p)) ? s.bookmarks.filter((b) => !samePlace(b, p)) : [{ ...p, at: new Date().toISOString() }, ...s.bookmarks] })),
  setLastRead: (p) => { const l = get().lastRead; if (l?.ayah !== p.ayah || l.w !== p.w) set({ lastRead: { ...p, at: new Date().toISOString() } }); },
  setRiwaya: (r, chosen = true) => set((s) => { const settings = { ...s.settings, riwaya: r, ...(chosen ? { riwayaAuto: false } : {}) }; const to = activeRiwaya(settings); return { settings, khatmas: s.khatmas.map((k) => alignKhatma(k, to)) }; }),
  alignKhatmas: () => { const to = activeRiwaya(get().settings); const old = get().khatmas; const khatmas = old.map((k) => alignKhatma(k, to)); if (khatmas.some((k, i) => k !== old[i])) set({ khatmas }); },
  addKhatma: (name, days) => set((s) => ({ khatmas: [{ id: `k${Date.now()}`, name, days, start: todayKey(), read: 0, log: {}, completed: null, riwaya: activeRiwaya(s.settings) }, ...s.khatmas] })),
  logKhatma: (id, pages) => {
    const t = todayKey(); let done = false; let delta = 0;
    set((s) => ({
      khatmas: s.khatmas.map((k) => {
        if (k.id !== id) return k;
        const today = k.log[t] ?? 0;
        const read = Math.min(TOTAL_PAGES, Math.max(k.read - today, k.read + pages));
        delta = read - k.read; done = read === TOTAL_PAGES && !k.completed;
        return { ...k, read, log: { ...k.log, [t]: today + delta }, completed: read === TOTAL_PAGES ? k.completed ?? t : null };
      }),
    }));
    set((s) => ({ pagesLog: { ...s.pagesLog, [t]: Math.max(0, (s.pagesLog[t] ?? 0) + delta) } }));
    if (delta > 0) get().award(`wird:${t}:${id}`, 10);
    if (done) get().award(`khatma:${id}`, 200);
  },
  removeKhatma: (id) => set((s) => ({ khatmas: s.khatmas.filter((k) => k.id !== id) })),
  startChallenge: (id) => set((s) => ({ challenges: { ...s.challenges, [id]: { start: todayKey(), log: {}, completed: null } } })),
  checkChallenge: (id, day, total) => {
    const c = get().challenges[id]; if (!c) return;
    const log = { ...c.log }; if (log[day]) delete log[day]; else log[day] = true;
    const completed = Object.keys(log).length >= total ? c.completed ?? day : null;
    set((s) => ({ challenges: { ...s.challenges, [id]: { ...c, log, completed } } }));
    if (log[day]) get().award(`ch:${id}:${c.start}:${day}`, 10);
    if (completed) get().award(`chdone:${id}:${c.start}`, 50);
  },
  stopChallenge: (id) => set((s) => { const c = { ...s.challenges }; delete c[id]; return { challenges: c }; }),
}), {
  name: 'wirdan-data', version: 3, migrate: upgrade, storage: createJSONStorage(() => AsyncStorage),
  partialize: (s) => pickData(s) as Store,
  merge: (p, cur) => {
    const saved = (p ?? {}) as Partial<Data>;
    return { ...cur, ...saved, settings: { ...cur.settings, ...saved.settings }, quiz: { ...cur.quiz, ...saved.quiz }, goals: { ...cur.goals, ...saved.goals } };
  },
}));
/** Data from another device or a backup brings its riwaya only if it was chosen by hand there and not here. */
export const keepRiwaya = (mine: Settings, theirs: Settings): Pick<Settings, 'riwaya' | 'riwayaAuto' | 'riwayaApproved' | 'riwayaAsked'> => { const s = mine.riwayaAuto && !theirs.riwayaAuto ? theirs : mine; return { riwaya: s.riwaya, riwayaAuto: s.riwayaAuto, riwayaApproved: mine.riwayaApproved, riwayaAsked: mine.riwayaAsked }; };
export function pickData(s: Data): Data {
  const keys = Object.keys(initialData()) as (keyof Data)[];
  return Object.fromEntries(keys.map((k) => [k, s[k]])) as unknown as Data;
}

/* ---- pure selectors, unit tested ---- */
export function khatmaPlan(k: Khatma, today: string) {
  const elapsed = Math.max(0, diffDays(k.start, today));
  const doneToday = k.log[today] ?? 0;
  const daysLeft = Math.max(1, k.days - elapsed);
  const left = TOTAL_PAGES - (k.read - doneToday);
  const target = k.completed ? 0 : Math.ceil(left / daysLeft);
  const from = Math.min(TOTAL_PAGES, k.read - doneToday + 1);
  const expected = Math.min(TOTAL_PAGES, Math.round((TOTAL_PAGES * elapsed) / k.days));
  return { target, doneToday, from, to: Math.min(TOTAL_PAGES, from + target - 1), daysLeft, late: !k.completed && k.read < expected, progress: k.read / TOTAL_PAGES };
}
export function streak(log: Record<string, number>, today: string) {
  let n = 0; let d = log[today] ? today : addDays(today, -1);
  while (log[d]) { n++; d = addDays(d, -1); }
  return n;
}
/** Level n starts at 50·(n-1)² XP. */
export const levelOf = (xp: number) => { const level = Math.floor(Math.sqrt(xp / 50)) + 1; const a = 50 * (level - 1) ** 2, b = 50 * level ** 2; return { level, into: xp - a, need: b - a }; };
/** Accepts only known keys of the right shape, so a damaged backup can never corrupt the app. */
export function sanitizeData(x: unknown): Data | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const base = initialData(); const src = x as Record<string, unknown>; const out = { ...base } as Record<string, unknown>; const kind = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v); let hits = 0;
  for (const k of Object.keys(base) as (keyof Data)[]) {
    const v = src[k]; if (v === undefined) continue; const b = base[k];
    if (kind(v) !== kind(b) && !(b === null && kind(v) === 'object')) continue;
    hits++;
    if (k === 'settings' || k === 'quiz' || k === 'goals') { const o = { ...(b as object) } as Record<string, unknown>; for (const j of Object.keys(o)) { const w = (v as Record<string, unknown>)[j]; if (w !== undefined && (kind(w) === kind(o[j]) || kind(o[j]) === 'null')) o[j] = w; } out[k] = o; } else out[k] = v;
  }
  return hits >= 3 ? (out as unknown as Data) : null;
}

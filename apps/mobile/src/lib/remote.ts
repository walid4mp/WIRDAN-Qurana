import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { AdConfig } from '../ads';
import type { Challenge } from './challenges';
import { API_URL, api, hasServer } from './api';
import { setTranslationOverrides, type Tri } from './i18n';
import { mergeQuestions, QUIZ_CATS, type Question } from './quiz';
import { RECITERS, type Reciter } from './reciters';

export interface Article { id: string; title: Tri; body: Tri; source: string; published: string }
export interface Announcement { id: string; title: Tri; body: Tri; at: string }
export interface RemoteCard { id: string; title: Tri; image: string; category: string }
export interface RemoteCategory { id: string; icon: string; title: Tri }
export interface Remote { ads: AdConfig; articles: Article[]; announcements: Announcement[]; challenges: Challenge[]; cards: RemoteCard[]; reciters: Reciter[]; categories: RemoteCategory[]; loaded: boolean }
const ADS_OFF: AdConfig = { enabled: false, testMode: true, placements: {}, units: {}, minIntervalSec: 300 };
export const useRemote = create<Remote>(() => ({ ads: ADS_OFF, articles: [], announcements: [], challenges: [], cards: [], reciters: RECITERS, categories: [], loaded: false }));
function apply(j: any) {
  mergeQuestions((j.questions ?? []) as Question[], j.removedQuestions ?? []); setTranslationOverrides(j.translations ?? {});
  const extra = (j.reciters ?? []) as (Reciter & { enabled?: boolean })[]; const m = new Map(RECITERS.map((r) => [r.id, r]));
  extra.forEach((r) => (r.enabled === false ? m.delete(r.id) : m.set(r.id, r)));
  useRemote.setState({ ads: { ...ADS_OFF, ...j.ads }, articles: j.articles ?? [], announcements: j.announcements ?? [], challenges: j.challenges ?? [], cards: ((j.cards ?? []) as RemoteCard[]).map((c) => ({ ...c, image: c.image.startsWith('/') ? `${API_URL}/v1${c.image}` : c.image })), categories: j.categories ?? [], reciters: m.size ? [...m.values()] : RECITERS, loaded: true });
}
export async function loadRemote() {
  if (!hasServer) return;
  try { const c = await AsyncStorage.getItem('content'); if (c) apply(JSON.parse(c)); } catch { /* ignore a broken cache */ }
  try { const j = await api('GET', '/content'); apply(j); await AsyncStorage.setItem('content', JSON.stringify(j)); } catch { /* offline: cached or bundled content stays */ }
}
/** Anonymous screen counters; no identifier is attached. */
const counts: Record<string, number> = {};
export const track = (screen: string) => { if (hasServer) counts[screen] = (counts[screen] ?? 0) + 1; };
export async function flushUsage() { const e = Object.entries(counts); if (!hasServer || !e.length) return; const body = Object.fromEntries(e); e.forEach(([k]) => delete counts[k]); await api('POST', '/events', { screens: body }).catch(() => e.forEach(([k, v]) => { counts[k] = (counts[k] ?? 0) + v; })); }
export const reportError = (e: unknown, screen?: string) => { if (hasServer) api('POST', '/errors', { message: String((e as Error)?.message ?? e).slice(0, 500), stack: String((e as Error)?.stack ?? '').slice(0, 4000), screen }).catch(() => {}); };
/** Built-in quiz topics with the editors' changes; [id, icon, ar, fr, en]. */
export function useQuizCats(): (readonly [string, string, string, string, string])[] {
  const extra = useRemote((s) => s.categories); const m = new Map<string, readonly [string, string, string, string, string]>(QUIZ_CATS.map((c) => [c[0], c]));
  extra.forEach((c) => m.set(c.id, [c.id, c.icon, ...c.title])); return [...m.values()];
}

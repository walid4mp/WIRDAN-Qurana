import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { ref, SURAHS } from './quran';
import { ayahFile, ayahUrl, type Reciter } from './reciters';

export const canDownload = Platform.OS !== 'web';
export const useDownloads = create<{ progress: Record<string, number> }>(() => ({ progress: {} }));
const dir = (r: string) => new Directory(Paths.document, 'recitations', r);
export function localAyah(r: Reciter, i: number): string | null { if (!canDownload) return null; const x = ref(i); const f = new File(dir(r.id), ayahFile(x.s, x.a)); return f.exists ? f.uri : null; }
export function surahDownloaded(r: Reciter, n: number) { if (!canDownload) return false; const d = dir(r.id); if (!d.exists) return false; for (let a = 1; a <= SURAHS[n - 1].count; a++) if (!new File(d, ayahFile(n, a)).exists) return false; return true; }
const cancelled = new Set<string>();
export async function downloadSurah(r: Reciter, n: number) {
  const key = `${r.id}:${n}`; if (useDownloads.getState().progress[key] !== undefined) return; cancelled.delete(key);
  const set = (v?: number) => useDownloads.setState((s) => { const p = { ...s.progress }; if (v === undefined) delete p[key]; else p[key] = v; return { progress: p }; });
  set(0);
  try {
    const d = dir(r.id); if (!d.exists) d.create({ intermediates: true, idempotent: true });
    const total = SURAHS[n - 1].count; let done = 0; const queue = Array.from({ length: total }, (_, i) => i + 1);
    const worker = async () => {
      for (let a = queue.shift(); a !== undefined; a = queue.shift()) {
        if (cancelled.has(key)) return; const target = new File(d, ayahFile(n, a));
        if (!target.exists) {
          // Download under a temporary name so an interrupted file is never mistaken for a complete one.
          const tmp = new File(d, `${ayahFile(n, a)}.part`); if (tmp.exists) tmp.delete();
          await File.downloadFileAsync(ayahUrl(r, n, a), tmp); await tmp.move(target);
        }
        set(++done / total);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  } finally { set(undefined); }
}
export const cancelDownload = (r: Reciter, n: number) => cancelled.add(`${r.id}:${n}`);
export function deleteSurah(r: Reciter, n: number) { for (let a = 1; a <= SURAHS[n - 1].count; a++) { const f = new File(dir(r.id), ayahFile(n, a)); if (f.exists) f.delete(); } }
export function downloadedBytes() { if (!canDownload) return 0; const d = new Directory(Paths.document, 'recitations'); return d.exists ? d.size ?? 0 : 0; }
export function deleteAll() { const d = new Directory(Paths.document, 'recitations'); if (d.exists) d.delete(); }
/** Keeps one adhan on the device so that it also plays without a connection. */
export function cachedFile(url: string, name: string) { if (!canDownload) return url; const f = new File(Paths.document, `adhan-${name}.mp3`); if (f.exists) return f.uri; const tmp = new File(Paths.cache, `adhan-${name}.part`); if (tmp.exists) tmp.delete(); File.downloadFileAsync(url, tmp).then(() => tmp.move(f)).catch(() => {}); return url; }

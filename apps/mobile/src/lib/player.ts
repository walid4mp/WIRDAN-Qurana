import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { create } from 'zustand';
import { localAyah } from './downloads';
import { mushafOf } from './mushaf';
import { ayahUrl, clipsFor, type Clip, type Reciter } from './reciters';
import { activeRiwaya } from './riwaya';
import { useRemote } from './remote';
import { useStore } from './store';

/** verses: what was asked for, in the current mushaf; queue: the files that recite it. repeat: times each verse is played; 0 repeats the verse until stopped. */
interface PlayerState { verses: number[]; queue: Clip[]; by: string; pos: number; playing: boolean; loading: boolean; repeat: number; left: number; error: boolean; loopRange: boolean; clip: string | null }
export const usePlayer = create<PlayerState>(() => ({ verses: [], queue: [], by: '', pos: -1, playing: false, loading: false, repeat: 1, left: 1, error: false, loopRange: false, clip: null }));
let player: AudioPlayer | null = null; let armed = false; let watchdog: ReturnType<typeof setTimeout> | undefined;
/** Reciters of the riwaya in use only. When there is none, nothing is played: another riwaya is never a substitute. */
export const recitersNow = (): Reciter[] => { const r = activeRiwaya(useStore.getState().settings); return useRemote.getState().reciters.filter((x) => x.riwaya === r); };
export const currentReciter = (): Reciter | undefined => { const l = recitersNow(); const s = useStore.getState().settings; const id = activeRiwaya(s) === 'warsh' ? s.reciterWarsh : s.reciter; return l.find((r) => r.id === id) ?? l[0]; };
export const chooseReciter = (r: Reciter) => useStore.getState().setSettings(r.riwaya === 'warsh' ? { reciterWarsh: r.id } : { reciter: r.id });
function ensure() {
  if (player) return player;
  void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  player = createAudioPlayer(null, { updateInterval: 250 });
  player.addListener('playbackStatusUpdate', (s) => {
    if (s.isLoaded && s.playing) { clearTimeout(watchdog); armed = true; }
    if (s.error) { fail(); return; }
    usePlayer.setState({ playing: s.playing, loading: !s.playing && s.isBuffering && armed === false });
    if (s.didJustFinish && armed) { armed = false; finished(); }
  });
  return player;
}
function fail() { clearTimeout(watchdog); player?.pause(); usePlayer.setState({ error: true, playing: false, loading: false }); }
function finished() {
  const s = usePlayer.getState();
  if (s.clip) { usePlayer.setState({ clip: null, playing: false }); return; }
  if (s.repeat === 0 || s.left > 1) { usePlayer.setState({ left: Math.max(1, s.left - 1) }); start(); return; }
  if (s.pos + 1 < s.queue.length) go(s.pos + 1); else if (s.loopRange) go(0); else stop();
}
function load(uri: string) {
  const p = ensure(); armed = false; clearTimeout(watchdog); usePlayer.setState({ loading: true, error: false });
  p.replace({ uri }); p.setPlaybackRate(usePlayer.getState().clip ? 1 : useStore.getState().settings.rate); p.play();
  watchdog = setTimeout(() => { if (!armed) fail(); }, 20000);
}
function start() {
  const { queue, pos } = usePlayer.getState(); const c = queue[pos]; const r = currentReciter(); if (!c || !r) return; const m = mushafOf(r.riwaya); const x = m.surahOf(c.v[0]);
  load(localAyah(r, c.s, c.a) ?? ayahUrl(r, c.s, c.a));
  try { player!.setActiveForLockScreen(true, { title: `${x.ar} – ${m.ref(c.v[0]).a}`, artist: r.ar }, { showNextTrack: false, showPreviousTrack: false }); } catch { /* lock-screen controls are optional */ }
}
function go(pos: number) {
  const { repeat, queue, verses, by } = usePlayer.getState(); const r = currentReciter(); if (!r) { stop(); return; }
  // Another reciter may cut the same verses into other files: continue from the same verse in the new files.
  if (by !== r.id) { const at = queue[pos]?.v[0]; const next = clipsFor(r, verses); usePlayer.setState({ queue: next, by: r.id }); pos = at === undefined ? 0 : Math.max(0, next.findIndex((c) => c.v.includes(at))); }
  usePlayer.setState({ pos, left: repeat || 1 }); start();
}
/** Plays verses of the mushaf in use. Returns false when no recitation of its riwaya is available. */
export function play(verses: number[], from = 0): boolean {
  const r = currentReciter(); if (!r) { stop(); return false; } const queue = clipsFor(r, verses);
  usePlayer.setState({ verses, queue, by: r.id, clip: null }); go(Math.max(0, queue.findIndex((c) => c.v.includes(verses[from])))); return true;
}
export function toggle() { const s = usePlayer.getState(); if (s.error) { if (s.clip) playClip(s.clip); else start(); return; } if (s.playing || s.loading) ensure().pause(); else ensure().play(); }
export const next = () => { const s = usePlayer.getState(); if (s.pos + 1 < s.queue.length) go(s.pos + 1); };
export const prev = () => { const s = usePlayer.getState(); if (s.pos > 0) go(s.pos - 1); };
export function stop() { clearTimeout(watchdog); armed = false; player?.pause(); try { player?.clearLockScreenControls(); } catch { /* none active */ } usePlayer.setState({ verses: [], queue: [], pos: -1, playing: false, loading: false, error: false, clip: null }); }
export function setRepeat(repeat: number) { usePlayer.setState({ repeat, left: repeat || 1 }); }
export function setRate(rate: number) { useStore.getState().setSettings({ rate }); player?.setPlaybackRate(rate); }
/** One-off audio: a dhikr recording or an alert preview. */
export function playClip(uri: string) { stop(); usePlayer.setState({ clip: uri }); load(uri); }
/** A sound that ships with the app. It is copied out of the package first: the player opens files, not packed resources. */
export async function playBundled(asset: number) {
  stop(); usePlayer.setState({ clip: `asset:${asset}` }); const a = Asset.fromModule(asset);
  try { await a.downloadAsync(); } catch { /* the address below still works where the file is served */ }
  if (usePlayer.getState().clip === `asset:${asset}`) playClip(a.localUri ?? a.uri);
}
export const currentClip = (s: PlayerState) => (s.pos >= 0 ? s.queue[s.pos] : undefined);
export const currentAyah = (s: PlayerState) => currentClip(s)?.v[0];

import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { create } from 'zustand';
import { localAyah } from './downloads';
import { ref, surahOf } from './quran';
import { ayahUrl, type Reciter } from './reciters';
import { useRemote } from './remote';
import { useStore } from './store';

/** repeat: times each verse is played; 0 repeats the verse until stopped. */
interface PlayerState { queue: number[]; pos: number; playing: boolean; loading: boolean; repeat: number; left: number; error: boolean; loopRange: boolean; clip: string | null }
export const usePlayer = create<PlayerState>(() => ({ queue: [], pos: -1, playing: false, loading: false, repeat: 1, left: 1, error: false, loopRange: false, clip: null }));
let player: AudioPlayer | null = null; let armed = false; let watchdog: ReturnType<typeof setTimeout> | undefined;
export const currentReciter = (): Reciter => { const l = useRemote.getState().reciters; return l.find((r) => r.id === useStore.getState().settings.reciter) ?? l[0]; };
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
  const { queue, pos } = usePlayer.getState(); const i = queue[pos]; if (i === undefined) return; const r = currentReciter(); const x = ref(i);
  load(localAyah(r, i) ?? ayahUrl(r, x.s, x.a));
  try { player!.setActiveForLockScreen(true, { title: `${surahOf(i).ar} – ${x.a}`, artist: r.ar }, { showNextTrack: false, showPreviousTrack: false }); } catch { /* lock-screen controls are optional */ }
}
function go(pos: number) { const { repeat } = usePlayer.getState(); usePlayer.setState({ pos, left: repeat || 1 }); start(); }
export function play(queue: number[], from = 0) { usePlayer.setState({ queue, clip: null }); go(from); }
export function toggle() { const s = usePlayer.getState(); if (s.error) { if (s.clip) playClip(s.clip); else start(); return; } if (s.playing || s.loading) ensure().pause(); else ensure().play(); }
export const next = () => { const s = usePlayer.getState(); if (s.pos + 1 < s.queue.length) go(s.pos + 1); };
export const prev = () => { const s = usePlayer.getState(); if (s.pos > 0) go(s.pos - 1); };
export function stop() { clearTimeout(watchdog); armed = false; player?.pause(); try { player?.clearLockScreenControls(); } catch { /* none active */ } usePlayer.setState({ queue: [], pos: -1, playing: false, loading: false, error: false, clip: null }); }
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
export const currentAyah = (s: PlayerState) => (s.pos >= 0 ? s.queue[s.pos] : undefined);

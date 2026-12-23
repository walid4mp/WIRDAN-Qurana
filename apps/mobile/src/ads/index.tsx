import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { useStore } from '../lib/store';
import { useRemote } from '../lib/remote';

export type AdFormat = 'banner' | 'native' | 'interstitial' | 'rewarded';
/** The only surfaces that may ever carry an ad. Anything else does not type-check. */
export type Placement = 'more_bottom' | 'weather_bottom' | 'gallery_feed' | 'quiz_result' | 'articles_feed';
export interface AdConfig { enabled: boolean; testMode: boolean; placements: Partial<Record<Placement, boolean>>; units: Partial<Record<`${'android' | 'ios'}_${AdFormat}`, string>>; minIntervalSec: number }
export const DEFAULT_ADS: AdConfig = { enabled: false, testMode: true, placements: {}, units: {}, minIntervalSec: 300 };
/** Google's public demo units: https://developers.google.com/admob/android/test-ads */
export const TEST_UNITS = { android_banner: 'ca-app-pub-3940256099942544/9214589741', android_interstitial: 'ca-app-pub-3940256099942544/1033173712', android_rewarded: 'ca-app-pub-3940256099942544/5224354917', android_native: 'ca-app-pub-3940256099942544/2247696110', ios_banner: 'ca-app-pub-3940256099942544/2435281174', ios_interstitial: 'ca-app-pub-3940256099942544/4411468910', ios_rewarded: 'ca-app-pub-3940256099942544/1712485313', ios_native: 'ca-app-pub-3940256099942544/3986624511' } as const;

export interface AdProvider { init(): Promise<void>; /** Shows the regional consent form when required (UMP). */ requestConsent(): Promise<'personalized' | 'limited' | 'denied'>; Banner: ComponentType<{ unitId: string; personalized: boolean }>; showInterstitial(unitId: string): Promise<void>; showRewarded(unitId: string): Promise<boolean> }
let provider: AdProvider | null = null;
/** Called once at start-up by a build that ships an ads SDK. No SDK is bundled today. */
export const registerAdProvider = (p: AdProvider) => { provider = p; };

/** Worship surfaces: ads are refused here whatever the remote configuration says. */
export const PROTECTED = [/^\/quran/, /^\/reader/, /^\/adhkar/, /^\/adhan/, /^\/prayer/, /^\/khatma/, /^\/ramadan/, /^\/qibla/, /^\/onboarding/, /^\/$/];
export function canShow(o: { config: AdConfig; placement: Placement; path: string; hasProvider: boolean; nearPrayer: boolean; audioPlaying: boolean }) {
  return o.config.enabled && o.hasProvider && !!o.config.placements[o.placement] && !PROTECTED.some((r) => r.test(o.path)) && !o.nearPrayer && !o.audioPlaying;
}
export function AdSlot({ placement }: { placement: Placement }) {
  const path = usePathname(); const config = useRemote((s) => s.ads); const personalized = useStore((s) => s.settings.personalizedAds) === true;
  const ok = canShow({ config, placement, path, hasProvider: !!provider, nearPrayer: false, audioPlaying: false });
  const [ready, setReady] = useState(false);
  useEffect(() => { if (ok) provider!.init().then(() => provider!.requestConsent()).then((c) => setReady(c !== 'denied')).catch(() => setReady(false)); }, [ok]);
  if (!ok || !ready || !provider) return null;
  const unit = config.testMode ? TEST_UNITS.android_banner : config.units.android_banner; if (!unit) return null;
  const B = provider.Banner; return <View style={{ alignItems: 'center', marginVertical: 12 }}><B unitId={unit} personalized={personalized} /></View>;
}

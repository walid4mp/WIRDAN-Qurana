import { LinearGradient } from 'expo-linear-gradient';
import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, Pattern as P, Rect } from 'react-native-svg';
import type { Prayer } from '../lib/prayer';

/** Interlaced khatam lattice: two rotated squares joined by straight straps. */
/** The rectangle has a fixed, generous size: on phones a percentage keeps the first measured height when the parent grows. */
export function Lattice({ color, opacity = 0.12, size = 64 }: { color: string; opacity?: number; size?: number }) {
  const id = `k${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}><Defs><P id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 80 80"><G stroke={color} strokeWidth={1.3} fill="none"><Path d="M22 22H58V58H22Z" /><Path d="M40 14.5L65.5 40L40 65.5L14.5 40Z" /><Path d="M40 14.5V0M40 65.5V80M14.5 40H0M65.5 40H80" /><Path d="M22 22L0 0M58 22L80 0M58 58L80 80M22 58L0 80" /></G></P></Defs><Rect width={3000} height={3000} fill={`url(#${id})`} opacity={opacity} /></Svg>;
}
/** The sky follows the prayer now in force, so the hero itself tells the time of day. */
export const SKY: Record<Prayer, { g: [string, string, string]; ink: string; soft: string; night: boolean; wall: string }> = {
  fajr: { g: ['#0A2A3A', '#1F5A5B', '#D9A860'], ink: '#FFFBEF', soft: '#E6E9DC', night: true, wall: '#062018' },
  sunrise: { g: ['#1C6E78', '#4C9A8C', '#EBD49A'], ink: '#FFFFFF', soft: '#F4F6EA', night: false, wall: '#0A3B2E' },
  dhuhr: { g: ['#0C5946', '#1F7D61', '#A6C99A'], ink: '#FFFFFF', soft: '#E6F1E6', night: false, wall: '#0A3B2E' },
  asr: { g: ['#175943', '#5B8350', '#E3BC63'], ink: '#FFFFFF', soft: '#F0F0DC', night: false, wall: '#0A3326' },
  maghrib: { g: ['#1B2F4A', '#7A4B52', '#E08F4C'], ink: '#FFFBEF', soft: '#F3E4D3', night: true, wall: '#0A211B' },
  isha: { g: ['#04130F', '#0A2E27', '#1C5647'], ink: '#FFFBEF', soft: '#C9D9CD', night: true, wall: '#020C09' },
};
const STARS = [[30, 20, 1.2], [78, 48, 0.8], [120, 16, 1], [168, 60, 0.7], [205, 26, 1.3], [250, 44, 0.8], [292, 14, 1], [330, 58, 1.1], [368, 28, 0.8], [52, 80, 0.7], [146, 92, 0.8], [310, 96, 0.9]];
const WINGS = [...Array(40).keys()].flatMap((i) => [-20 - i * 32, 400 + i * 32]);
const SIDES = [...Array(9).keys()].flatMap((i) => [-116 - i * 160, 484 + i * 160]);
/** Horseshoe-arched arcade with a square Maghrebi minaret. */
export function Mosque({ wall, lit, height = 118 }: { wall: string; lit: string; height?: number | `${number}%` }) {
  const arch = (x: number, w = 20, y = 160) => `M${x} ${y}v-20a${w * 0.53} ${w * 0.55} 0 1 1 ${w} 0v20z`;
  return <Svg width="100%" height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMax meet">
    {/* The arcade runs past the 400-unit drawing on both sides, so wide screens get a longer wall instead of a cropped dome. */}
    <G fill={wall}>
      <Rect x={-1600} y={122} width={3600} height={39} />{SIDES.map((x) => <Path key={x} d={`M${x} 124c-4-18 8-25 22-37c14 12 26 19 22 37z`} />)}
      <Path d="M306 160V46h34v114z" /><Path d="M303 46v-7h5v-5h6v5h6v-5h6v5h6v-5h6v5h5v7z" /><Path d="M314 34V16h18v18z" /><Path d="M313 16c0-7 6-8 10-14c4 6 10 7 10 14z" /><Rect x={322.2} y={-8} width={1.6} height={12} />
      <Path d="M0 160v-38h400v38z" /><Path d="M118 124c-8-34 12-46 42-70c30 24 50 36 42 70z" /><Rect x={159} y={36} width={2} height={20} /><Path d="M108 122h104v8H108z" />
      <Path d="M44 124c-4-18 8-25 22-37c14 12 26 19 22 37z" /><Path d="M232 124c-4-18 8-25 22-37c14 12 26 19 22 37z" /><Path d="M360 122c-2-13 6-18 16-27c10 9 18 14 16 27z" />
      <Path d="M0 122v-5h6v5h8v-5h6v5h8v-5h6v5h360v0h6v38H0z" />
    </G>
    <G fill={lit}>{WINGS.map((x) => <Path key={x} d={arch(x)} opacity={0.85} />)}{[12, 44, 76, 108].map((x) => <Path key={x} d={arch(x)} opacity={0.85} />)}<Path d={arch(147, 26)} />{[192, 224, 256].map((x) => <Path key={x} d={arch(x)} opacity={0.85} />)}<Path d={arch(364)} opacity={0.85} /><Path d="M317 74v-9a6.500 6.500 0 1 1 12 0v9z" opacity={0.9} /><Path d="M317 104v-9a6.500 6.500 0 1 1 12 0v9z" opacity={0.55} /></G>
    <Circle cx={160} cy={33} r={3.4} fill={lit} /><Circle cx={161.6} cy={32} r={2.8} fill={wall} />
  </Svg>;
}
export function Sky({ p, progress, children, art = true }: { p: Prayer; progress: number; children: ReactNode; art?: boolean }) {
  const s = SKY[p]; const x = 40 + 320 * progress; const y = 110 - Math.sin(progress * Math.PI) * 78;
  return <LinearGradient colors={s.g} locations={[0, 0.55, 1]} style={{ overflow: 'hidden' }}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Lattice color={s.ink} opacity={0.055} size={84} />{art ? <Svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="xMidYMin slice" style={StyleSheet.absoluteFill}>{s.night ? STARS.map(([a, b, r], i) => <Circle key={i} cx={a} cy={b} r={r} fill="#FFFBEF" opacity={0.75} />) : null}<Circle cx={x} cy={y} r={s.night ? 12 : 30} fill="#F5DC9A" opacity={s.night ? 0.12 : 0.14} /><Circle cx={x} cy={y} r={s.night ? 8 : 13} fill="#F7E3AE" opacity={s.night ? 0.75 : 0.3} /></Svg> : null}</View>
    {children}<View pointerEvents="none" style={{ marginTop: -14 }}><Mosque wall={s.wall} lit={s.night ? '#E9B95C' : s.g[1]} /></View></LinearGradient>;
}
/** Mark: an open mushaf beneath a crescent, inside the khatam star. */
export function Logo({ size = 72, gold = '#D9B563', bg = '#0A3B2E', page = '#FAF6EC' }: { size?: number; gold?: string; bg?: string; page?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 100 100"><Path d="M50 2L64 16H84V36L98 50L84 64V84H64L50 98L36 84H16V64L2 50L16 36V16H36Z" fill={bg} stroke={gold} strokeWidth={2.4} strokeLinejoin="round" /><Path d="M56.500 23a13.500 13.500 0 1 0 6.500 18a11 11 0 1 1-6.500-18z" fill={gold} /><Path d="M50 62C42 54 32 53 23 55V73C32 71 42 72 50 79C58 72 68 71 77 73V55C68 53 58 54 50 62Z" fill={page} /><Path d="M50 62V79" stroke={bg} strokeWidth={1.8} /><Path d="M29 60c6-.6 11 .6 15.500 4M29 65.500c6-.6 11 .6 15.500 4M71 60c-6-.6-11 .6-15.500 4M71 65.500c-6-.6-11 .6-15.500 4" stroke={gold} strokeWidth={1.500} fill="none" strokeLinecap="round" /></Svg>;
}

import { LinearGradient } from 'expo-linear-gradient';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { Lattice, Mosque } from './art';
import type { Riwaya } from '../lib/riwaya';
import { Ar, T } from './kit';

export type Format = 'square' | 'story';
export const FORMATS: Record<Format, number> = { square: 1, story: 16 / 9 };
export const DESIGNS = [
  { id: 0, n: ['زمرد', 'Émeraude', 'Emerald'], g: ['#0F6B4F', '#0A3B2E'], ink: '#FAF6EC', acc: '#D9B563', art: 'lattice' }, { id: 1, n: ['عاج', 'Ivoire', 'Ivory'], g: ['#FFFDF5', '#F1E8CF'], ink: '#0A3B2E', acc: '#9A7626', art: 'arch' },
  { id: 2, n: ['ليل', 'Nuit', 'Night'], g: ['#061C2B', '#1C5647'], ink: '#FFFBEF', acc: '#E9C46A', art: 'mosque' }, { id: 3, n: ['غروب', 'Crépuscule', 'Dusk'], g: ['#2B2A4A', '#8A4F4F', '#E3A15E'], ink: '#FFFBEF', acc: '#FCE3AE', art: 'mosque' },
  { id: 4, n: ['زليج', 'Zellige', 'Zellige'], g: ['#0B4A5A', '#0A3440'], ink: '#FFFBEF', acc: '#E3C47C', art: 'zellige' }, { id: 5, n: ['ذهب', 'Or', 'Gold'], g: ['#EBD49A', '#C9A24B'], ink: '#0A2A20', acc: '#0A3B2E', art: 'rosette' },
  { id: 6, n: ['زيتون', 'Olive', 'Olive'], g: ['#4B5A33', '#28341F'], ink: '#FAF6EC', acc: '#D8CF9A', art: 'arch' }, { id: 7, n: ['رمان', 'Grenade', 'Pomegranate'], g: ['#6E1F2E', '#3A0F1A'], ink: '#FFF6EA', acc: '#E3B873', art: 'rosette' },
] as const;
function Art({ kind, c, mh }: { kind: string; c: string; mh: number }) {
  const id = `c${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (kind === 'lattice') return <><Lattice color={c} opacity={0.2} size={70} /><View style={[StyleSheet.absoluteFill, { margin: '4.5%', borderWidth: 1.500, borderColor: c }]} /></>;
  if (kind === 'zellige') return <><Lattice color={c} opacity={0.4} size={44} /><View style={[StyleSheet.absoluteFill, { margin: '8%', backgroundColor: '#0A3440', borderWidth: 2, borderColor: c }]} /></>;
  if (kind === 'arch') return <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Defs><ClipPath id={id}><Path d="M0 0H100V100H0Z" /></ClipPath></Defs><G clipPath={`url(#${id})`} fill="none" stroke={c}><Path d="M7 97V34C7 28 12 27 12 22C12 10 34 9 50 3C66 9 88 10 88 22C88 27 93 28 93 34V97Z" strokeWidth={0.9} /><Path d="M10 94V35C10 30 15 28 15 23C15 13 36 12 50 6.500C64 12 85 13 85 23C85 28 90 30 90 35V94Z" strokeWidth={0.35} /></G></Svg>;
  if (kind === 'rosette') return <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Svg width="150%" height="150%" viewBox="0 0 200 200" opacity={0.17}>{Array.from({ length: 12 }, (_, i) => <G key={i} transform={`rotate(${i * 30} 100 100)`}><Path d="M100 100C78 72 78 38 100 8C122 38 122 72 100 100Z" fill="none" stroke={c} strokeWidth={1.300} /><Rect x={72} y={72} width={56} height={56} fill="none" stroke={c} strokeWidth={0.8} /></G>)}<Circle cx={100} cy={100} r={92} fill="none" stroke={c} strokeWidth={1.200} /></Svg></View>;
  return <><Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMin slice" style={StyleSheet.absoluteFill}>{[[12, 9, 0.5], [30, 16, 0.35], [47, 7, 0.45], [88, 24, 0.4], [70, 30, 0.3], [20, 32, 0.3], [60, 18, 0.35], [93, 8, 0.45]].map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#FFFBEF" />)}<Path d="M88 4.5a4 4 0 1 0 3 6.700a4.700 4.700 0 0 1-3-6.700z" fill={c} /></Svg><View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}><Mosque wall="#04130F" lit={c} height={mh} /></View></>;
}
/** Text shrinks with length, so a verse is always shown whole and never cut or stretched. */
export function fitSize(len: number, w: number, h: number, quran: boolean) { return Math.max(w * 0.03, Math.min(w * 0.098, Math.sqrt((w * h) / (Math.max(len, 1) * (quran ? 1.05 : 0.95))) * 0.98)); }
export function CardArt({ design, format, width, ar, quran, label, sub }: { design: number; format: Format; width: number; ar: string; quran?: boolean | Riwaya; label?: string; sub?: string }) {
  const d = DESIGNS[design] ?? DESIGNS[0]; const h = width * FORMATS[format]; const mosque = d.art === 'mosque'; const u = width / 360; const mh = width * 0.3; const len = ar.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08f0-\u08f2]/g, '').length + (sub?.length ?? 0) * 0.35;
  const boxH = (h - (mosque ? mh * 1.25 : 0)) * 0.62; const fs = fitSize(len, width * 0.74, boxH, !!quran);
  return <LinearGradient colors={d.g as unknown as [string, string]} style={{ width, height: h, overflow: 'hidden' }}><Art kind={d.art} c={d.acc} mh={mh} /><View style={{ flex: 1, paddingHorizontal: width * 0.13, paddingTop: width * (mosque ? 0.17 : 0.1), paddingBottom: (mosque ? mh : 0) + width * 0.06, alignItems: 'center', justifyContent: 'center' }}><View style={{ flex: 1, justifyContent: 'center', width: '100%' }}><Ar quran={quran} center size={fs} allowFontScaling={false} style={{ color: d.ink, lineHeight: fs * (quran ? 2 : 1.8) }}>{ar}</Ar>{sub ? <T center allowFontScaling={false} c={d.ink} style={{ fontSize: Math.max(4, fs * 0.45), lineHeight: Math.max(4, fs * 0.45) * 1.6, marginTop: 6 * u, opacity: 0.9 }}>{sub}</T> : null}{label ? <T v="medium" center allowFontScaling={false} c={d.acc} style={{ fontSize: 13 * u, lineHeight: 21 * u, marginTop: 8 * u }}>{label}</T> : null}</View><T center allowFontScaling={false} c={d.ink} style={{ fontSize: 9.500 * u, lineHeight: 15 * u, opacity: 0.75 }}>WIRDAN | Qurana</T></View></LinearGradient>;
}

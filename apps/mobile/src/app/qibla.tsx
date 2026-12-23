import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { useI18n } from '../lib/i18n';
import { qiblaBearing } from '../lib/prayer';
import { useStore } from '../lib/store';
import { NoLocation } from '../ui/content';
import { Btn, Note, Screen, success, T } from '../ui/kit';
import { F, useTheme } from '../ui/theme';
export default function Qibla() {
  const { L, N } = useI18n(); const t = useTheme(); const loc = useStore((s) => s.settings.location); const [head, setHead] = useState<number | null>(null); const [acc, setAcc] = useState(3); const [state, setState] = useState<'idle' | 'on' | 'denied'>(Platform.OS === 'web' ? 'denied' : 'idle'); const title = L('القبلة', 'Qibla', 'Qibla');
  useEffect(() => { if (Platform.OS !== 'web') Location.getForegroundPermissionsAsync().then((p) => { if (p.granted) setState('on'); }).catch(() => {}); }, []);
  useEffect(() => { if (state !== 'on') return; let sub: Location.LocationSubscription | undefined; let off = false; Location.watchHeadingAsync((h) => { setHead(h.trueHeading >= 0 ? h.trueHeading : h.magHeading); setAcc(h.accuracy); }).then((s) => { if (off) s.remove(); else sub = s; }).catch(() => setState('denied')); return () => { off = true; sub?.remove(); }; }, [state]);
  const q = loc ? qiblaBearing(loc) : 0; const h = head ?? 0; const diff = ((q - h + 540) % 360) - 180; const ok = head !== null && Math.abs(diff) < 4; useEffect(() => { if (ok) success(); }, [ok]);
  if (!loc) return <Screen title={title}><NoLocation /></Screen>;
  return <Screen title={title}><View style={{ alignItems: 'center', gap: 10 }}><T v="h2" center c={ok ? 'primary' : 'ink'}>{ok ? L('أنت باتجاه القبلة', 'Vous êtes face à la Qibla', 'You are facing the Qibla') : head === null ? L('اتجاه القبلة من الشمال', 'Direction depuis le nord', 'Direction from north') : diff > 0 ? L('استدر يميناً', 'Tournez à droite', 'Turn right') : L('استدر يساراً', 'Tournez à gauche', 'Turn left')}</T><T v="title" center>{N(`${Math.round(q)}°`)}</T>
    <Svg width={310} height={310} viewBox="0 0 310 310" accessibilityLabel={`${title} ${Math.round(q)}°`}><Path d="M155 4l9 15h-18z" fill={ok ? t.primary : t.gold} /><G transform={`rotate(${-h} 155 155)`}><Circle cx={155} cy={155} r={128} fill={t.surface} stroke={ok ? t.primary : t.gold} strokeWidth={3} />{Array.from({ length: 72 }, (_, i) => <Line key={i} x1={155} y1={30} x2={155} y2={i % 6 ? 36 : 44} stroke={i % 18 ? t.line : t.ink} strokeWidth={i % 6 ? 1.500 : 2.500} transform={`rotate(${i * 5} 155 155)`} />)}{([['N', 0], ['E', 90], ['S', 180], ['W', 270]] as const).map(([d, a]) => <SvgText key={d} x={155} y={64} fontFamily={F.bold} fontSize={17} fill={a ? t.soft : t.danger} textAnchor="middle" transform={`rotate(${a} 155 155)`}>{L({ N: 'ش', E: 'ق', S: 'ج', W: 'غ' }[d], d === 'W' ? 'O' : d, d)}</SvgText>)}
      <G transform={`rotate(${q} 155 155)`}><Path d="M155 74L167 155H143Z" fill={t.primary} /><Path d="M155 226L163 155H147Z" fill={t.line} /><Path d="M143 82h24v22h-24z" fill="#1A1712" /><Path d="M143 88h24v3.500h-24z" fill="#C9A24B" /></G><Circle cx={155} cy={155} r={8} fill={t.gold} /></G></Svg><T c="soft" center>{loc.name}</T></View>
    {state === 'idle' ? <Btn icon="compass" title={L('تشغيل البوصلة', 'Activer la boussole', 'Turn on compass')} onPress={async () => setState((await Location.requestForegroundPermissionsAsync().catch(() => ({ granted: false }))).granted ? 'on' : 'denied')} /> : null}{state === 'denied' ? <Note>{L('البوصلة غير متاحة هنا. استعمل الزاوية أعلاه مع أي بوصلة، والشمال في الأعلى.', 'Boussole indisponible : utilisez l’angle ci-dessus, nord en haut.', 'The compass is unavailable here. Use the angle above with any compass; north is up.')}</Note> : null}{state === 'on' && acc <= 1 ? <Note icon="sync">{L('دقة البوصلة ضعيفة. حرّك الهاتف على شكل 8 وابتعد عن المعادن.', 'Précision faible : décrivez un 8 avec le téléphone, loin du métal.', 'Low accuracy. Move the phone in a figure 8, away from metal.')}</Note> : null}</Screen>;
}

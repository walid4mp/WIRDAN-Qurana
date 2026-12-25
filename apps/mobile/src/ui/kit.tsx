import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { create } from 'zustand';
import { START, useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import type { Riwaya } from '../lib/riwaya';
import { F, S, useTheme, type Theme } from './theme';

export const tap = () => { if (Platform.OS !== 'web' && useStore.getState().settings.haptics) void Haptics.selectionAsync(); };
export const success = () => { if (Platform.OS !== 'web' && useStore.getState().settings.haptics) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); };

type V = 'title' | 'h1' | 'h2' | 'h3' | 'body' | 'medium' | 'small' | 'smallM' | 'num' | 'arabic';
const VAR: Record<V, TextStyle> = {
  title: { fontFamily: F.headB, fontSize: 28, lineHeight: 42 }, h1: { fontFamily: F.headB, fontSize: 22, lineHeight: 34 }, h2: { fontFamily: F.head, fontSize: 18, lineHeight: 29 }, h3: { fontFamily: F.bold, fontSize: 16, lineHeight: 26 },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 25 }, medium: { fontFamily: F.medium, fontSize: 15, lineHeight: 25 }, small: { fontFamily: F.body, fontSize: 13, lineHeight: 21 }, smallM: { fontFamily: F.medium, fontSize: 13, lineHeight: 21 },
  num: { fontFamily: F.bold, fontSize: 15, lineHeight: 24, fontVariant: ['tabular-nums'] }, arabic: { fontFamily: F.text, fontSize: 21, lineHeight: 40 },
};
export function T({ v = 'body', c, center, style, ...p }: TextProps & { v?: V; c?: keyof Theme | (string & {}); center?: boolean }) {
  const t = useTheme(); const color = (c && c in t ? (t as Record<string, unknown>)[c] : c ?? t.ink) as string;
  return <Text maxFontSizeMultiplier={1.5} {...p} style={[VAR[v], { color, textAlign: center ? 'center' : START }, style]} />;
}
/** Arabic religious text: always right-to-left, whatever the interface language. */
export function Ar({ quran, size, style, center, ...p }: TextProps & { /** The riwaya of the text: each has the font its marks were designed for. */ quran?: boolean | Riwaya; size?: number; center?: boolean }) {
  const t = useTheme(); const { rtl } = useI18n(); const fs = size ?? (quran ? 26 : 21);
  return <Text maxFontSizeMultiplier={1.4} {...(Platform.OS === 'web' ? { lang: 'ar', dir: 'rtl' } as object : {})} {...p} style={[{ fontFamily: quran === 'warsh' ? F.warsh : quran ? F.quran : F.text, fontSize: fs, lineHeight: fs * (quran ? 2.15 : 1.9), color: t.ink, writingDirection: 'rtl', textAlign: center ? 'center' : rtl || Platform.OS === 'web' ? START : 'right' }, style]} />;
}
export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
export const Icon = ({ n, s = 22, c }: { n: string; s?: number; c?: keyof Theme | (string & {}) }) => { const t = useTheme(); return <MaterialCommunityIcons name={n as IconName} size={s} color={(c && c in t ? (t as Record<string, unknown>)[c] : c ?? t.soft) as string} />; };

export function Press({ onPress, children, style, label, role = 'button', selected, disabled, onLongPress, checked, testID }: { onPress?: () => void; onLongPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; label?: string; role?: 'button' | 'link' | 'tab' | 'switch' | 'radio' | 'checkbox'; selected?: boolean; checked?: boolean; disabled?: boolean; testID?: string }) {
  return <Pressable testID={testID} accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ selected, disabled, checked }} aria-checked={checked} disabled={disabled} hitSlop={4} onLongPress={onLongPress} onPress={onPress && (() => { tap(); onPress(); })} style={({ pressed }) => [style, pressed && { opacity: 0.65 }, disabled && { opacity: 0.45 }]}>{children}</Pressable>;
}
export function IconBtn({ n, label, onPress, c, s = 24, active, disabled }: { n: string; label: string; onPress: () => void; c?: string; s?: number; active?: boolean; disabled?: boolean }) {
  return <Press label={label} onPress={onPress} disabled={disabled} selected={active} style={st.iconBtn}><Icon n={n} s={s} c={active ? 'goldInk' : c ?? 'ink'} /></Press>;
}
export function Btn({ title, onPress, icon, kind = 'primary', loading, disabled, style }: { title: string; onPress: () => void; icon?: string; kind?: 'primary' | 'soft' | 'line' | 'danger'; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(); const fg = kind === 'primary' ? t.onPrimary : kind === 'danger' ? t.danger : t.primary;
  return <Press label={title} onPress={onPress} disabled={disabled || loading} style={[st.btn, { backgroundColor: kind === 'primary' ? t.primary : kind === 'soft' ? t.tint : 'transparent', borderColor: kind === 'line' ? t.line : kind === 'danger' ? t.danger : 'transparent' }, style]}>
    {loading ? <ActivityIndicator color={fg} size="small" /> : icon ? <Icon n={icon} s={20} c={fg} /> : null}<T v="medium" c={fg} center style={{ flexShrink: 1 }}>{title}</T></Press>;
}
export function Chip({ title, on, onPress, icon, role = 'radio' }: { title: string; on?: boolean; onPress: () => void; icon?: string; role?: 'radio' | 'checkbox' | 'button' }) {
  const t = useTheme();
  return <Press label={title} role={role} selected={on} checked={role === 'button' ? undefined : !!on} onPress={onPress} style={[st.chip, { backgroundColor: on ? t.primary : t.surface, borderColor: on ? t.primary : t.line }]}>{icon ? <Icon n={icon} s={16} c={on ? t.onPrimary : t.soft} /> : null}<T v="smallM" c={on ? t.onPrimary : t.ink}>{title}</T></Press>;
}
export const Chips = <K extends string | number>({ items, value, onChange, wrap }: { items: readonly { k: K; t: string; icon?: string }[]; value: K; onChange: (k: K) => void; wrap?: boolean }) => {
  const body = items.map((i) => <Chip key={i.k} title={i.t} icon={i.icon} on={i.k === value} onPress={() => onChange(i.k)} />);
  return wrap ? <View style={st.wrap}>{body}</View> : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: S.s, paddingVertical: 2 }}>{body}</ScrollView>;
};
/** A group of related rows. Rows are separated by hairlines rather than being separate cards. */
export function Group({ children, title, style }: { children: ReactNode; title?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={{ gap: S.s }}>{title ? <T v="h2" accessibilityRole="header">{title}</T> : null}<View style={[{ backgroundColor: t.surface, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: t.line, overflow: 'hidden' }, style]}>{children}</View></View>;
}
export function Row({ icon, title, sub, right, onPress, chevron, danger, last, on, label }: { icon?: string; title: string; sub?: string; right?: ReactNode; onPress?: () => void; chevron?: boolean; danger?: boolean; last?: boolean; on?: boolean; label?: string }) {
  const t = useTheme(); const { rtl } = useI18n();
  const body = <>{icon ? <Icon n={icon} c={danger ? 'danger' : 'primary'} /> : null}<View style={{ flex: 1 }}><T v="medium" c={danger ? 'danger' : 'ink'}>{title}</T>{sub ? <T v="small" c="soft">{sub}</T> : null}</View>{right}{on !== undefined ? <Icon n={on ? 'check-circle' : 'circle-outline'} c={on ? 'primary' : 'faint'} /> : null}{chevron ?? (!!onPress && on === undefined && !right) ? <Icon n={rtl ? 'chevron-left' : 'chevron-right'} c="faint" /> : null}</>;
  const s = [st.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }];
  return onPress ? <Press label={label ?? title} selected={on} onPress={onPress} style={s}>{body}</Press> : <View style={s}>{body}</View>;
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme();
  return <Press role="switch" checked={on} label={label} onPress={() => onChange(!on)} style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? t.primary : t.dark ? '#365447' : '#B9B79F', alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? t.onPrimary : '#FFFEFA' }} /></Press>;
}
export const SwitchRow = ({ on, onChange, ...p }: { on: boolean; onChange: (v: boolean) => void; title: string; sub?: string; icon?: string; last?: boolean }) => <Row {...p} right={<Toggle on={on} onChange={onChange} label={p.title} />} />;
export function Stepper({ value, onChange, min = -60, max = 60, step = 1, fmt, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; fmt?: (n: number) => string; label: string }) {
  const { N, L } = useI18n(); const t = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.sunken, borderRadius: 10 }}><IconBtn n="minus" s={18} label={`${label}: ${L('إنقاص', 'diminuer', 'decrease')}`} disabled={value <= min} onPress={() => onChange(Math.max(min, +(value - step).toFixed(2)))} /><T v="num" center style={{ minWidth: 46 }}>{fmt ? fmt(value) : N(value > 0 && min < 0 ? `+${value}` : value)}</T><IconBtn n="plus" s={18} label={`${label}: ${L('زيادة', 'augmenter', 'increase')}`} disabled={value >= max} onPress={() => onChange(Math.min(max, +(value + step).toFixed(2)))} /></View>;
}
export function Bar({ v, h = 8, c }: { v: number; h?: number; c?: string }) { const t = useTheme(); return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }} style={{ height: h, borderRadius: h, backgroundColor: t.dark ? t.sunken : t.line, overflow: 'hidden' }}><View style={{ width: `${Math.min(100, Math.max(0, v * 100))}%`, height: h, borderRadius: h, backgroundColor: c ?? t.gold }} /></View>; }
export function Ring({ v, size = 64, w = 6, children, c, track }: { v: number; size?: number; w?: number; children?: ReactNode; c?: string; track?: string }) {
  const t = useTheme(); const r = (size - w) / 2; const len = 2 * Math.PI * r;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Svg width={size} height={size} style={StyleSheet.absoluteFill}><Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? t.line} strokeWidth={w} fill="none" />{v > 0 ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={c ?? t.gold} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - Math.min(1, v))} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null}</Svg>{children}</View>;
}
/** Eight-pointed khatam star, the mushaf's own marker, used to number surahs and verses. */
export function Star({ children, size = 40, c, fill }: { children?: ReactNode; size?: number; c?: string; fill?: string }) {
  const t = useTheme(); const pts = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 37.5 : 48; const a = (i * Math.PI) / 8 - Math.PI / 2; return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`; });
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}><Path d={`M${pts.join('L')}Z`} fill={fill ?? 'none'} stroke={c ?? t.gold} strokeWidth={3} strokeLinejoin="round" /></Svg>{children}</View>;
}
export function Field({ label, error, hint, ...p }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const t = useTheme();
  return <View style={{ gap: 6 }}><T v="smallM">{label}</T><TextInput accessibilityLabel={label} placeholderTextColor={t.faint} {...p} style={[{ fontFamily: F.body, fontSize: 16, color: t.ink, backgroundColor: t.surface, borderWidth: 1, borderColor: error ? t.danger : t.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, textAlign: START }, p.multiline && { minHeight: 90, textAlignVertical: 'top' }, p.style]} />{error || hint ? <T v="small" c={error ? 'danger' : 'soft'}>{error ?? hint}</T> : null}</View>;
}
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (s: string) => void; placeholder: string }) {
  const t = useTheme(); const { L } = useI18n();
  return <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingStart: 12 }}><Icon n="magnify" /><TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.faint} autoCorrect={false} style={{ flex: 1, minWidth: 0, fontFamily: F.body, fontSize: 15, color: t.ink, paddingHorizontal: 10, minHeight: 48, textAlign: START }} />{value ? <IconBtn n="close" s={18} label={L('مسح', 'Effacer', 'Clear')} onPress={() => onChange('')} /> : null}</View>;
}
export function Empty({ icon, title, sub, action }: { icon: string; title: string; sub?: string; action?: ReactNode }) { return <View style={{ alignItems: 'center', padding: S.xl, gap: S.s }}><Icon n={icon} s={44} c="gold" /><T v="h3" center>{title}</T>{sub ? <T c="soft" center style={{ maxWidth: 380 }}>{sub}</T> : null}{action}</View>; }
export function Note({ children, icon = 'information-outline' }: { children: ReactNode; icon?: string }) { const t = useTheme(); return <View style={{ flexDirection: 'row', gap: 10, backgroundColor: t.goldTint, padding: 12, borderRadius: 10 }}><Icon n={icon} s={20} c="goldInk" /><T v="small" style={{ flex: 1 }}>{children}</T></View>; }

export function Header({ title, right, back = true }: { title: string; right?: ReactNode; back?: boolean }) {
  const r = useRouter(); const { rtl, L } = useI18n(); const ins = useSafeAreaInsets(); const t = useTheme();
  return <View style={{ paddingTop: ins.top, backgroundColor: t.bg }}><View style={st.header}>{back ? <IconBtn n={rtl ? 'arrow-right' : 'arrow-left'} label={L('رجوع', 'Retour', 'Back')} onPress={() => (r.canGoBack() ? r.back() : r.replace('/'))} /> : <View style={{ width: 8 }} />}<T v="h1" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>{title}</T>{right}</View></View>;
}
export function Screen({ title, right, back, children, header, scroll = true, gap = S.xl }: { title: string; right?: ReactNode; back?: boolean; children: ReactNode; header?: ReactNode; scroll?: boolean; gap?: number }) {
  const t = useTheme(); const ins = useSafeAreaInsets();
  const inner = <View style={[st.column, { gap }]}>{children}</View>;
  return <View style={{ flex: 1, backgroundColor: t.bg }}><Header title={title} right={right} back={back} />{header ? <View style={[st.column, { flexGrow: 0, paddingBottom: S.m }]}>{header}</View> : null}
    {scroll ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: ins.bottom + 40, paddingTop: S.xs }}>{inner}</ScrollView></KeyboardAvoidingView> : children}</View>;
}
export function Dir({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) { const { rtl } = useI18n(); const d = rtl ? 'rtl' : 'ltr'; return <View {...(Platform.OS === 'web' ? { dir: d } as object : {})} style={[{ flex: 1, direction: d }, style]}>{children}</View>; }
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useTheme(); const ins = useSafeAreaInsets(); const { L } = useI18n();
  return <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent><Dir style={{ justifyContent: 'flex-end' }}><Pressable accessibilityLabel={L('إغلاق', 'Fermer', 'Close')} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,22,15,0.55)' }]} />
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ maxHeight: '88%', width: '100%', maxWidth: 680, alignSelf: 'center' }}><View style={{ backgroundColor: t.bg, borderTopStartRadius: 22, borderTopEndRadius: 22, maxHeight: '100%' }}><View style={[st.header, { paddingStart: 20 }]}><T v="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</T><IconBtn n="close" label={L('إغلاق', 'Fermer', 'Close')} onPress={onClose} /></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: ins.bottom + 24, gap: S.l }}>{children}</ScrollView></View></KeyboardAvoidingView></Dir></Modal>;
}

const useUi = create<{ toast: string | null; ask: { title: string; body: string; ok: string; danger?: boolean; run: () => void } | null }>(() => ({ toast: null, ask: null }));
export const toast = (m: string) => useUi.setState({ toast: m });
export const confirm = (title: string, body: string, ok: string, run: () => void, danger = true) => useUi.setState({ ask: { title, body, ok, run, danger } });
export function Overlays() {
  const { toast: m, ask } = useUi(); const t = useTheme(); const ins = useSafeAreaInsets(); const { L } = useI18n(); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { if (m) { clearTimeout(timer.current); timer.current = setTimeout(() => useUi.setState({ toast: null }), 3200); } }, [m]);
  const close = () => useUi.setState({ ask: null });
  return <>{m ? <View pointerEvents="none" accessibilityLiveRegion="polite" role="status" style={{ position: 'absolute', bottom: ins.bottom + 84, left: 20, right: 20, alignItems: 'center' }}><View style={{ backgroundColor: t.dark ? t.gold : '#0A3B2E', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11, maxWidth: 480 }}><T v="medium" center c={t.dark ? '#04160F' : '#FAF6EC'}>{m}</T></View></View> : null}
    <Modal visible={!!ask} transparent animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>{ask ? <Dir style={{ justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(4,22,15,0.6)' }}><View role="dialog" style={{ backgroundColor: t.surface, borderRadius: 18, padding: 22, gap: 12, width: '100%', maxWidth: 420 }}><T v="h2">{ask.title}</T><T c="soft">{ask.body}</T><View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}><Btn kind="line" title={L('إلغاء', 'Annuler', 'Cancel')} onPress={close} style={{ flex: 1 }} /><Btn kind={ask.danger ? 'danger' : 'primary'} title={ask.ok} onPress={() => { close(); ask.run(); }} style={{ flex: 1 }} /></View></View></Dir> : null}</Modal></>;
}
export const st = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, btn: { minHeight: 48, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, minHeight: 38 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.s }, row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 56, width: '100%', maxWidth: 760, alignSelf: 'center' }, column: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 18 }, line: { flexDirection: 'row', alignItems: 'center', gap: S.s }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s },
});

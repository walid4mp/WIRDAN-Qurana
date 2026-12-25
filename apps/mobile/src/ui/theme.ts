import { useColorScheme } from 'react-native';
import { useStore } from '../lib/store';

const light = {
  dark: false, bg: '#FAF6EC', surface: '#FFFEFA', sunken: '#F0EBDB', line: '#E2DAC4', ink: '#12271F', soft: '#51655B', faint: '#66776E',
  primary: '#0F6B4F', onPrimary: '#FFFEFA', tint: '#E1EEE5', gold: '#C9A24B', goldInk: '#80601A', goldTint: '#F5EBD0', danger: '#A33327', ok: '#0F6B4F',
};
export type Theme = typeof light;
const dark: Theme = {
  dark: true, bg: '#071F18', surface: '#0E2C23', sunken: '#04160F', line: '#1E4236', ink: '#F3EEDD', soft: '#B2C4B8', faint: '#8FA599',
  primary: '#4FBF93', onPrimary: '#04160F', tint: '#143B2F', gold: '#D9B563', goldInk: '#E3C47C', goldTint: '#2E3319', danger: '#F09A8C', ok: '#4FBF93',
};
export function useTheme(): Theme {
  const pref = useStore((s) => s.settings.theme); const sys = useColorScheme();
  return (pref === 'system' ? sys : pref) === 'dark' ? dark : light;
}
export const F = { quran: 'AmiriQuran', warsh: 'Warsh', text: 'Amiri', textB: 'AmiriB', head: 'Head', headB: 'HeadB', body: 'Body', medium: 'BodyM', bold: 'BodyB' } as const;
export const S = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

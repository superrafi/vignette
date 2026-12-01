import { useColorScheme } from 'react-native';

const light = {
  bg: '#F4F2EE',
  card: '#FFFFFF',
  ink: '#16181D',
  muted: '#6A6F7A',
  line: '#E2DFD8',
  accent: '#C8102E',
  onAccent: '#FFFFFF',
  ok: '#1E7A4A',
  okBg: '#E1F1E7',
  warn: '#8A5A00',
  warnBg: '#FBEBC8',
  bad: '#B3132B',
  badBg: '#FADDE1',
  neutralBg: '#ECEAE5',
};

const dark: typeof light = {
  bg: '#101114',
  card: '#1B1D22',
  ink: '#F2F1EE',
  muted: '#9A9FA9',
  line: '#2C2F36',
  accent: '#E4364F',
  onAccent: '#FFFFFF',
  ok: '#6FD39B',
  okBg: '#173524',
  warn: '#F0C465',
  warnBg: '#3A2E10',
  bad: '#FF8B9B',
  badBg: '#40161D',
  neutralBg: '#26292F',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

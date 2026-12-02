import { TextStyle } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  radarArc: string;
  radarGrid: string;
  notchBg: string;
  tabBarBg: string;
  capsuleBg: string;
  shadowColor: string;
}

/**
 * Paper White (极简纸白): Warm archival boarding-pass stock + deep instrument ink + international signal vermilion.
 */
export const lightPalette: ThemePalette = {
  mode: 'light',
  bg: '#F4F3EE',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EAE8E0',
  border: '#E2DFD5',
  borderStrong: '#CCC7B8',
  text: '#101319',
  textSecondary: '#4E5563',
  textMuted: '#89909E',
  accent: '#E04826',
  accentSoft: 'rgba(224, 72, 38, 0.10)',
  accentText: '#FFFFFF',
  success: '#0D9464',
  successSoft: 'rgba(13, 148, 100, 0.11)',
  warning: '#C8780A',
  warningSoft: 'rgba(200, 120, 10, 0.11)',
  danger: '#D63838',
  dangerSoft: 'rgba(214, 56, 56, 0.11)',
  radarArc: '#E04826',
  radarGrid: 'rgba(16, 19, 25, 0.10)',
  notchBg: '#F4F3EE',
  tabBarBg: 'rgba(255, 255, 255, 0.94)',
  capsuleBg: '#12151C',
  shadowColor: '#101319',
};

/**
 * Cockpit Dark (驾驶舱暗黑): Deep avionics OLED + instrument bezel + luminous signal accents.
 */
export const darkPalette: ThemePalette = {
  mode: 'dark',
  bg: '#090B0F',
  surface: '#12161E',
  surfaceElevated: '#1A202B',
  surfaceMuted: '#1E2532',
  border: '#232B3A',
  borderStrong: '#344056',
  text: '#F2F4F8',
  textSecondary: '#9BA5B8',
  textMuted: '#636D82',
  accent: '#FF5C35',
  accentSoft: 'rgba(255, 92, 53, 0.16)',
  accentText: '#FFFFFF',
  success: '#22C98A',
  successSoft: 'rgba(34, 201, 138, 0.14)',
  warning: '#F5A623',
  warningSoft: 'rgba(245, 166, 35, 0.15)',
  danger: '#F25555',
  dangerSoft: 'rgba(242, 85, 85, 0.15)',
  radarArc: '#FF5C35',
  radarGrid: 'rgba(242, 244, 248, 0.12)',
  notchBg: '#090B0F',
  tabBarBg: 'rgba(18, 22, 30, 0.95)',
  capsuleBg: '#1E2532',
  shadowColor: '#000000',
};

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const SPRING_SNAPPY = {
  damping: 20,
  stiffness: 280,
  mass: 0.75,
};

export const SPRING_GENTLE = {
  damping: 24,
  stiffness: 190,
  mass: 0.9,
};

import { Platform, TextStyle, ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  hairline: string;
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
  dockBg: string;
  dockBorder: string;
  capsuleBg: string;
  capsuleText: string;
  capsulePlaceholder: string;
  heroGlow: string;
  shadowColor: string;
}

/**
 * Paper White (极简纸白): Apple × Flighty archival minimalism.
 * Warm ceramic alabaster canvas, pure white elevated instruments, deep ink typography, aviation electric blue + vermilion accents.
 */
export const lightPalette: ThemePalette = {
  mode: 'light',
  bg: '#F5F5F3',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EFEFEA',
  hairline: 'rgba(17, 19, 24, 0.06)',
  border: 'rgba(17, 19, 24, 0.08)',
  borderStrong: 'rgba(17, 19, 24, 0.16)',
  text: '#111318',
  textSecondary: '#4B5262',
  textMuted: '#8B92A2',
  accent: '#111318',
  accentSoft: 'rgba(17, 19, 24, 0.06)',
  accentText: '#FFFFFF',
  success: '#0E9F6E',
  successSoft: 'rgba(14, 159, 110, 0.10)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.10)',
  danger: '#E03E3E',
  dangerSoft: 'rgba(224, 62, 62, 0.10)',
  radarArc: '#0066FF',
  radarGrid: 'rgba(17, 19, 24, 0.09)',
  notchBg: '#F5F5F3',
  dockBg: 'rgba(255, 255, 255, 0.92)',
  dockBorder: 'rgba(17, 19, 24, 0.08)',
  capsuleBg: '#14171F',
  capsuleText: '#F8F9FB',
  capsulePlaceholder: 'rgba(248, 249, 251, 0.50)',
  heroGlow: 'rgba(0, 102, 255, 0.08)',
  shadowColor: '#0F172A',
};

/**
 * Cockpit Dark (深空暗黑): Deep Apple OLED obsidian + luminous precision hairlines.
 */
export const darkPalette: ThemePalette = {
  mode: 'dark',
  bg: '#08090C',
  surface: '#111318',
  surfaceElevated: '#171A22',
  surfaceMuted: '#1B1F28',
  hairline: 'rgba(255, 255, 255, 0.07)',
  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  text: '#F5F7FA',
  textSecondary: '#A1AAB8',
  textMuted: '#656E7F',
  accent: '#F5F7FA',
  accentSoft: 'rgba(255, 255, 255, 0.09)',
  accentText: '#08090C',
  success: '#26D095',
  successSoft: 'rgba(38, 208, 149, 0.13)',
  warning: '#F5A623',
  warningSoft: 'rgba(245, 166, 35, 0.14)',
  danger: '#F45B5B',
  dangerSoft: 'rgba(244, 91, 91, 0.14)',
  radarArc: '#3B82F6',
  radarGrid: 'rgba(255, 255, 255, 0.10)',
  notchBg: '#08090C',
  dockBg: 'rgba(20, 23, 31, 0.92)',
  dockBorder: 'rgba(255, 255, 255, 0.10)',
  capsuleBg: '#1A1E28',
  capsuleText: '#F5F7FA',
  capsulePlaceholder: 'rgba(245, 247, 250, 0.44)',
  heroGlow: 'rgba(59, 130, 246, 0.14)',
  shadowColor: '#000000',
};

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export function cardShadow(palette: ThemePalette): ViewStyle {
  if (palette.mode === 'dark') {
    return {};
  }
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: palette.shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.055,
      shadowRadius: 18,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: palette.shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 20,
    },
  })!;
}

export const SPRING_SNAPPY = {
  damping: 22,
  stiffness: 300,
  mass: 0.72,
};

export const SPRING_GENTLE = {
  damping: 24,
  stiffness: 185,
  mass: 0.88,
};

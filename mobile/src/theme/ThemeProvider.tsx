import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from './tokens';

const THEME_STORAGE_KEY = 'airpulse.themeMode.v2';

interface ThemeContextValue {
  mode: ThemeMode;
  palette: ThemePalette;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleLightDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  palette: lightPalette,
  isDark: false,
  setMode: () => {},
  toggleLightDark: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  // Default to Paper White (极简纸白)
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((saved) => {
      if (saved === 'system' || saved === 'light' || saved === 'dark') {
        setModeState(saved);
      }
    });
  }, []);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  };

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
    return {
      mode,
      palette: resolvedDark ? darkPalette : lightPalette,
      isDark: resolvedDark,
      setMode,
      toggleLightDark: () => setMode(resolvedDark ? 'light' : 'dark'),
    };
  }, [mode, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type Palette } from './colors';
import { useApp } from '@/store/app';

type Theme = { c: Palette; dark: boolean };

const ThemeContext = createContext<Theme>({ c: lightColors, dark: false });

/**
 * Follows the system scheme unless she has chosen one in Settings. Dark is a
 * first-class scheme (own surfaces and accents), not an inversion.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useApp((s) => s.prefs.theme);
  const dark = pref === 'system' ? system === 'dark' : pref === 'dark';
  const value = useMemo<Theme>(() => ({ c: dark ? darkColors : lightColors, dark }), [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

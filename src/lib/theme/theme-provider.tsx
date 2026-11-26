// Applies the website's palette to the whole app: light or dark from the phone's setting
// (the website's default "system" theme), plus the brand colour the admin picked on the
// web admin panel's Theme page (GET /settings/theme). Tailwind classes read the CSS
// variables set here; navigation bars and icons read `useTheme().colors`.

import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { useColorScheme, vars } from 'nativewind';
import { api } from '../api/endpoints';
import { DEFAULT_GLOW, GLOW_STRENGTH, resolveTokens, type GlowLevel } from './brand';
import { rgb, type ThemeTokens } from './tokens';

type Colors = { [K in keyof ThemeTokens]: string };

type ThemeValue = {
  scheme: 'light' | 'dark';
  tokens: ThemeTokens;
  /** Ready-to-use "rgb(...)" strings for style props (tab bar, headers, icons, status bar). */
  colors: Colors;
  /** Brand glow strength under CTAs, set by the admin (1 = vivid, 0 = none). */
  glow: number;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';

  const { data } = useQuery({
    queryKey: ['settings', 'theme'],
    queryFn: api.settings.theme,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const value = useMemo<ThemeValue>(() => {
    const tokens = resolveTokens(scheme, data?.brandColor);
    const colors = Object.fromEntries(
      Object.entries(tokens).map(([k, v]) => [k, rgb(v)]),
    ) as Colors;
    const glowLevel: GlowLevel = data?.glow ?? DEFAULT_GLOW;
    return { scheme, tokens, colors, glow: GLOW_STRENGTH[glowLevel] ?? 1 };
  }, [scheme, data?.brandColor, data?.glow]);

  const cssVars = useMemo(
    () => vars(Object.fromEntries(Object.entries(value.tokens).map(([k, v]) => [`--${k}`, v]))),
    [value.tokens],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1, backgroundColor: value.colors.bg }, cssVars]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

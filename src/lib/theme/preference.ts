// Light / dark / "same as phone" choice on the Account screen. "system" is the default,
// like the website. Saved on the phone and applied at app start.

import * as SecureStore from 'expo-secure-store';
import { colorScheme } from 'nativewind';
import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';
const KEY = 'dc.theme';

type State = {
  preference: ThemePreference;
  load: () => Promise<void>;
  setPreference: (p: ThemePreference) => Promise<void>;
};

export const useThemePreference = create<State>((set) => ({
  preference: 'system',
  load: async () => {
    const saved = (await SecureStore.getItemAsync(KEY).catch(() => null)) as ThemePreference | null;
    if (saved === 'light' || saved === 'dark') {
      colorScheme.set(saved);
      set({ preference: saved });
    }
  },
  setPreference: async (preference) => {
    colorScheme.set(preference);
    set({ preference });
    await SecureStore.setItemAsync(KEY, preference).catch(() => {});
  },
}));

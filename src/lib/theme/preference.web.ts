// Web preview only: NativeWind can't switch light / dark by hand on the web while it
// follows the system setting (darkMode "media"), so the choice is kept in memory and the
// page follows the browser. The phone app uses preference.ts.

import { create } from 'zustand';
import type { ThemePreference } from './preference';

export type { ThemePreference };

type State = {
  preference: ThemePreference;
  load: () => Promise<void>;
  setPreference: (p: ThemePreference) => Promise<void>;
};

export const useThemePreference = create<State>((set) => ({
  preference: 'system',
  load: async () => {},
  setPreference: async (preference) => set({ preference }),
}));

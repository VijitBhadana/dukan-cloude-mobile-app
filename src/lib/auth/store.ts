// Login session — the app's version of the website's AuthProvider (frontend/lib/auth-context.tsx).
// The token lives in the phone's encrypted keychain (expo-secure-store) instead of localStorage.
// Phase 1 adds refresh tokens (backend addition) so users stay signed in for longer.

import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { configureApiAuth } from '../api/client';
import { api } from '../api/endpoints';
import type { AuthUser } from './types';

const TOKEN_KEY = 'dc.accessToken';
const USER_KEY = 'dc.authUser';

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  /** False until the saved session has been read from the keychain at app start. */
  hydrated: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  /** Stores an already-issued token/user (e.g. right after OTP verification). */
  setSession: (accessToken: string, user: AuthUser) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const [token, rawUser] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(USER_KEY),
      ]);
      if (token && rawUser) {
        set({ token, user: JSON.parse(rawUser) as AuthUser });
        // A saved session ends once the admin suspends (or removes) the account: the
        // client signs out on 401/403. Offline / server asleep keeps the saved session.
        api.users.me().catch(() => {});
      }
    } catch {
      // unreadable keychain entry — start signed out
    } finally {
      set({ hydrated: true });
    }
  },

  login: async (email, password) => {
    const res = await api.auth.login(email, password);
    await get().setSession(res.accessToken, res.user);
    return res.user;
  },

  setSession: async (accessToken, user) => {
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
    ]);
    set({ token: accessToken, user });
  },

  logout: async () => {
    set({ token: null, user: null });
    await Promise.all([SecureStore.deleteItemAsync(TOKEN_KEY), SecureStore.deleteItemAsync(USER_KEY)]).catch(() => {});
  },
}));

configureApiAuth({
  getToken: () => useAuth.getState().token,
  onUnauthorized: () => {
    void useAuth.getState().logout();
  },
});

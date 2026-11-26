// Login session — the app's version of the website's AuthProvider (frontend/lib/auth-context.tsx).
// Tokens live in the phone's encrypted keychain (expo-secure-store) instead of localStorage.
// The refresh token (from the updated backend) keeps people signed in after the 7-day
// access token runs out; on an older backend there is none and they log in again, as today.

import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { ApiError, configureApiAuth } from '../api/client';
import { api, type LoginResponse } from '../api/endpoints';
import { registerPushToken, unregisterPushToken } from '../push';
import { getGoogleIdToken, signOutOfGoogle } from './google';
import type { AuthUser } from './types';

const TOKEN_KEY = 'dc.accessToken';
const REFRESH_KEY = 'dc.refreshToken';
const USER_KEY = 'dc.authUser';

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  /** False until the saved session has been read from the keychain at app start. */
  hydrated: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  /** null when the person closed the Google sheet. */
  loginWithGoogle: () => Promise<{ user: AuthUser; isNewUser: boolean } | null>;
  /** Stores an already-issued session (e.g. right after OTP verification). */
  setSession: (res: LoginResponse) => Promise<void>;
  /** After a profile edit, so the header and account card show the new name. */
  updateUser: (patch: Partial<AuthUser>) => Promise<void>;
  /** Trades the refresh token for a new session; false if there is none or it was refused. */
  refresh: () => Promise<boolean>;
  logout: () => Promise<void>;
};

let refreshing: Promise<boolean> | null = null;

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const [token, refreshToken, rawUser] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(REFRESH_KEY),
        SecureStore.getItemAsync(USER_KEY),
      ]);
      if (token && rawUser) {
        set({ token, refreshToken, user: JSON.parse(rawUser) as AuthUser });
        // A saved session ends once the admin suspends (or removes) the account: the
        // client signs out on 401/403. Offline / server asleep keeps the saved session.
        api.users
          .me()
          .then((me) => {
            const current = get().user;
            if (current && (me.name !== current.name || me.role !== current.role)) {
              void get().updateUser({ name: me.name, role: me.role });
            }
          })
          .catch(() => {});
        void registerPushToken();
      }
    } catch {
      // unreadable keychain entry — start signed out
    } finally {
      set({ hydrated: true });
    }
  },

  login: async (email, password) => {
    const res = await api.auth.login(email, password);
    await get().setSession(res);
    return res.user;
  },

  loginWithGoogle: async () => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return null;
    let res;
    try {
      res = await api.auth.google(idToken);
    } catch (err) {
      await signOutOfGoogle();
      // The live server gets this endpoint with the backend update.
      if (err instanceof ApiError && err.status === 404) {
        throw new ApiError(404, 'Google login will work after the server update. Please use email and password for now.');
      }
      throw err;
    }
    await get().setSession(res);
    return { user: res.user, isNewUser: !!res.isNewUser };
  },

  setSession: async ({ accessToken, refreshToken, user }) => {
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, accessToken),
      refreshToken ? SecureStore.setItemAsync(REFRESH_KEY, refreshToken) : SecureStore.deleteItemAsync(REFRESH_KEY),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
    ]);
    set({ token: accessToken, refreshToken: refreshToken ?? null, user });
    void registerPushToken();
  },

  updateUser: async (patch) => {
    const current = get().user;
    if (!current) return;
    const user = { ...current, ...patch };
    set({ user });
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)).catch(() => {});
  },

  refresh: () => {
    // Several requests may hit a 401 at once — they all wait for one refresh.
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const refreshToken = get().refreshToken;
      if (!refreshToken) return false;
      try {
        const res = await api.auth.refresh(refreshToken);
        await Promise.all([
          SecureStore.setItemAsync(TOKEN_KEY, res.accessToken),
          res.refreshToken ? SecureStore.setItemAsync(REFRESH_KEY, res.refreshToken) : Promise.resolve(),
          SecureStore.setItemAsync(USER_KEY, JSON.stringify(res.user)),
        ]);
        set({ token: res.accessToken, refreshToken: res.refreshToken ?? refreshToken, user: res.user });
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  },

  logout: async () => {
    // Needs the login token, so before it is cleared. Don't wait on a sleeping server.
    if (get().token) await Promise.race([unregisterPushToken(), new Promise((r) => setTimeout(r, 3000))]);
    set({ token: null, refreshToken: null, user: null });
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
      signOutOfGoogle(),
    ]).catch(() => {});
  },
}));

configureApiAuth({
  getToken: () => useAuth.getState().token,
  onUnauthorized: () => {
    // Clear right away (no push-token call — the token is already refused).
    useAuth.setState({ token: null, refreshToken: null, user: null });
    void Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]).catch(() => {});
  },
  refreshSession: () => useAuth.getState().refresh(),
});

// Saves this phone's Firebase push token with the backend after login, so orders, chat
// and delivery requests can reach it (the notifications themselves arrive in Phase 4).
// Android only for now. Everything here is best effort: a failure never blocks login.

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api/endpoints';

const PUSH_TOKEN_KEY = 'dc.pushToken';

async function devicePushToken(): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  try {
    // Loaded lazily: Expo Go has no Firebase push on Android.
    const Notifications = await import('expo-notifications');
    const token = await Notifications.getDevicePushTokenAsync();
    return typeof token.data === 'string' ? token.data : null;
  } catch {
    return null;
  }
}

export async function registerPushToken() {
  const token = await devicePushToken();
  if (!token) return;
  try {
    await api.devices.register(token, 'android');
    await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token);
  } catch {
    // backend not updated yet / offline — tried again on the next app start
  }
}

/** Call while still signed in (it needs the login token). */
export async function unregisterPushToken() {
  try {
    const token = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
    if (!token) return;
    await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
    await api.devices.remove(token);
  } catch {
    // ignore
  }
}

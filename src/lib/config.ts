import Constants from 'expo-constants';

// Where the app finds the DukanCloude backend (the same NestJS API the website uses).
//
// 1. EXPO_PUBLIC_API_URL in mobile-app/.env wins — set it to the live backend
//    (e.g. https://<backend-host>/api) to test on a phone without running anything locally.
// 2. Otherwise, in development, the app talks to the backend on the PC that runs
//    `npm start`: Expo already knows that PC's Wi-Fi IP (it's in the QR code), so a phone
//    on the same Wi-Fi reaches http://<pc-ip>:4000/api with no setup.
// 3. Last resort: localhost (only works in an emulator / simulator on the same PC).

const BACKEND_PORT = process.env.EXPO_PUBLIC_BACKEND_PORT || '4000';

function devMachineHost(): string | null {
  // e.g. "192.168.1.7:8081" while Metro is serving the app.
  const hostUri = Constants.expoConfig?.hostUri ?? null;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  return host || null;
}

function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  const host = devMachineHost();
  if (__DEV__ && host) return `http://${host}:${BACKEND_PORT}/api`;
  return `http://localhost:${BACKEND_PORT}/api`;
}

export const API_URL = resolveApiUrl();

/** Public website — used for share links and the legal pages. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || 'https://dukancloude.com').replace(/\/+$/, '');

/** Web OAuth client of the Firebase project — Google returns ID tokens for this audience. */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

export const APP_VERSION =Constants.expoConfig?.version ?? '1.0.0';

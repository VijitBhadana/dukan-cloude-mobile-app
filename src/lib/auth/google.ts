// "Continue with Google": Google signs the person in on the phone and hands the app an
// ID token, which the backend checks (POST /auth/google). No client secret is involved.
//
// The native module only exists in the DukanCloude development / release build, not in
// Expo Go — so it is loaded lazily and a clear message is shown instead of a crash.

import { GOOGLE_WEB_CLIENT_ID } from '../config';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

let loaded: GoogleModule | null = null;
let configured = false;

async function google(): Promise<GoogleModule> {
  if (!loaded) {
    try {
      loaded = await import('@react-native-google-signin/google-signin');
    } catch {
      throw new GoogleSignInError('Google login works in the DukanCloude app build, not in Expo Go.');
    }
  }
  if (!configured) {
    if (!GOOGLE_WEB_CLIENT_ID) throw new GoogleSignInError('Google login is not set up in this build yet.');
    loaded.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, scopes: ['email', 'profile'] });
    configured = true;
  }
  return loaded;
}

export class GoogleSignInError extends Error {}

/** The Google ID token, or null if the person closed the Google sheet. */
export async function getGoogleIdToken(): Promise<string | null> {
  const g = await google();
  try {
    await g.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Always show the account chooser, so a shared phone can pick another account.
    if (g.GoogleSignin.hasPreviousSignIn()) await g.GoogleSignin.signOut();
    const response = await g.GoogleSignin.signIn();
    if (!g.isSuccessResponse(response)) return null;
    if (!response.data.idToken) throw new GoogleSignInError('Google did not return your account details. Please try again.');
    return response.data.idToken;
  } catch (err) {
    if (err instanceof GoogleSignInError) throw err;
    if (g.isErrorWithCode(err)) {
      if (err.code === g.statusCodes.SIGN_IN_CANCELLED) return null;
      if (err.code === g.statusCodes.IN_PROGRESS) throw new GoogleSignInError('Google login is already open.');
      if (err.code === g.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new GoogleSignInError('Google Play services are missing or out of date on this phone.');
      }
    }
    throw new GoogleSignInError('Could not log in with Google. Please try again.');
  }
}

/** Forget the Google account on this phone (on logout). Never throws. */
export async function signOutOfGoogle() {
  try {
    if (!loaded) return;
    await loaded.GoogleSignin.signOut();
  } catch {
    // nothing to do
  }
}

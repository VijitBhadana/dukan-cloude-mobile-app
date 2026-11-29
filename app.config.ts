/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import type { ConfigContext, ExpoConfig } from 'expo/config';

// One config for Android and iOS. Values that only exist once the client hands over
// their accounts (Firebase files, EAS project id, Google client ids) are picked up
// automatically when present, so the app keeps building before they arrive.

const APP_ID = 'com.dukancloude.app'; // Play Store package / App Store bundle id — permanent once published.

const EAS_PROJECT_ID = 'a1609754-c3a7-4e52-84e0-569782242339';

const exists =(file: string) => fs.existsSync(path.join(__dirname, file));
const androidFirebase = './firebase/google-services.json';
const iosFirebase = './firebase/GoogleService-Info.plist';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'DukanCloude',
  slug: 'dukancloude',
  scheme: 'dukancloude',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  // Follows the phone's light/dark setting, like the website's "system" theme.
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: APP_ID,
    supportsTablet: true,
    ...(exists(iosFirebase) ? { googleServicesFile: iosFirebase } : {}),
    infoPlist: {
      NSLocationWhenInUseUsageDescription: 'DukanCloude uses your location to show shops and services near you.',
      NSCameraUsageDescription: 'DukanCloude uses the camera to take photos for your ads, products and documents.',
      NSPhotoLibraryUsageDescription: 'DukanCloude needs your photos to add pictures to your ads, products and documents.',
    },
  },
  android: {
    package: APP_ID,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
    },
    predictiveBackGestureEnabled: false,
    ...(exists(androidFirebase) ? { googleServicesFile: androidFirebase } : {}),
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'CAMERA'],
    // Website links to a shop, Cloude or job open the same screen in the app. Android only
    // trusts this once https://dukancloude.com/.well-known/assetlinks.json lists the app's
    // release signing key — until then these links keep opening in the browser.
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          { scheme: 'https', host: 'dukancloude.com', pathPrefix: '/listing/' },
          { scheme: 'https', host: 'dukancloude.com', pathPrefix: '/cloudes/' },
          { scheme: 'https', host: 'dukancloude.com', pathPrefix: '/jobs/' },
          { scheme: 'https', host: 'www.dukancloude.com', pathPrefix: '/listing/' },
          { scheme: 'https', host: 'www.dukancloude.com', pathPrefix: '/cloudes/' },
          { scheme: 'https', host: 'www.dukancloude.com', pathPrefix: '/jobs/' },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 140,
        backgroundColor: '#F6F7F9', // website --bg (light)
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0E1218' }, // website --bg (dark)
      },
    ],
    'expo-font',
    'expo-secure-store',
    // Google Sign-In: Android reads the OAuth clients from google-services.json.
    '@react-native-google-signin/google-signin',
    // Push token (FCM) for orders / chat / delivery alerts. Colour = website brand blue.
    ['expo-notifications', { color: '#007AFF' }],
    'expo-image',
    [
      'expo-location',
      { locationWhenInUsePermission: 'DukanCloude uses your location to show shops and services near you.' },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'DukanCloude needs your photos to add pictures to your ads, products and documents.',
        cameraPermission: 'DukanCloude uses the camera to take photos for your ads, products and documents.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  // Expo account (expo.dev): organization "dukancloudes-team", project "dukancloude".
  // Not secrets — EAS needs them in the config, also on cloud builds where .env is absent.
  owner: 'dukancloudes-team',
  extra: {
    eas: { projectId: process.env.EAS_PROJECT_ID || EAS_PROJECT_ID },
  },
});

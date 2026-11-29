// Share buttons send the website's own link (https://dukancloude.com/...): it opens for
// everyone, with or without the app. The app already has screens at the same paths
// (/listing/:id, /cloudes/:slug, /jobs/:id) and the Android intent filter for them — once
// the website serves /.well-known/assetlinks.json, these links open straight in the app.

import * as WebBrowser from 'expo-web-browser';
import { Share } from 'react-native';
import { SITE_URL } from './config';

/**
 * Opens a website page in an in-app browser tab. Used for "do it on the website" buttons —
 * a tab (unlike Linking.openURL) won't bounce back into the app once app links are on.
 */
export function openWebsite(url: string) {
  void WebBrowser.openBrowserAsync(url).catch(() => {});
}

export function listingUrl(id: string) {
  return `${SITE_URL}/listing/${id}`;
}

export function cloudeUrl(slug: string, categorySlug?: string) {
  return `${SITE_URL}/cloudes/${slug}${categorySlug ? `?category=${categorySlug}` : ''}`;
}

export function jobUrl(id: string) {
  return `${SITE_URL}/jobs/${id}`;
}

export async function shareLink(title: string, url: string) {
  try {
    await Share.share({ title, message: `${title} on DukanCloude\n${url}`, url });
  } catch {
    // the share sheet was closed or isn't available — nothing to do
  }
}

// The buyer's chosen location — the app's version of the website's navbar location picker
// (frontend/lib/user-location.ts). Home, Cloude pages and search show shops in and around it:
// the backend matches the city, its sub-areas, the pincode zone and ~25 km around lat/lng.
// Kept on the phone (not the account), like the website's cookie.

import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

/** `area` (a colony like "Ganga Nagar") is only shown; shops are matched by city and distance. */
export type UserLocation = { city: string; area?: string; pincode?: string; lat?: number; lng?: number };

const KEY = 'dc.location';

type LocationState = {
  location: UserLocation | null;
  loaded: boolean;
  load: () => Promise<void>;
  /** Saves, or clears with null ("All cities"). */
  set: (loc: UserLocation | null) => Promise<void>;
};

export const useUserLocation = create<LocationState>((set) => ({
  location: null,
  loaded: false,
  load: async () => {
    const raw = await SecureStore.getItemAsync(KEY).catch(() => null);
    let location: UserLocation | null = null;
    try {
      const v = raw ? JSON.parse(raw) : null;
      if (v && typeof v.city === 'string' && v.city.trim()) location = v;
    } catch {
      // unreadable — treat as no location
    }
    set({ location, loaded: true });
  },
  set: async (loc) => {
    set({ location: loc });
    if (loc) await SecureStore.setItemAsync(KEY, JSON.stringify(loc)).catch(() => {});
    else await SecureStore.deleteItemAsync(KEY).catch(() => {});
  },
}));

/** Query params the backend's "near" filters take (backend common/nearby.ts). */
export function nearParams(loc: UserLocation | null | undefined): Record<string, string | number | undefined> {
  if (!loc) return {};
  return { city: loc.city, pincode: loc.pincode, lat: loc.lat, lng: loc.lng };
}

/** Straight-line km from the buyer to a shop, or undefined when either has no coordinates. */
export function distanceKm(
  from: UserLocation | null | undefined,
  lat: number | null | undefined,
  lng: number | null | undefined,
): number | undefined {
  if (from?.lat == null || from.lng == null || lat == null || lng == null) return undefined;
  const rad = Math.PI / 180;
  const dLat = (lat - from.lat) * rad;
  const dLng = (lng - from.lng) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(from.lat * rad) * Math.cos(lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** "800 m" / "1.4 km" / "12 km". */
export function formatDistance(km: number) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** "Ganga Nagar, Meerut", or just "Meerut". */
export function locationLabel(loc: { city: string; area?: string }) {
  return loc.area ? `${loc.area}, ${loc.city}` : loc.city;
}

// Phone position → city / colony / pincode, and typed place → coordinates. Same sources as
// the website (frontend/lib/user-location.ts): Ola Maps through our backend first (names
// Indian colonies best), OpenStreetMap's Nominatim when that's unavailable or slow.

import * as Location from 'expo-location';
import { api } from '../api/endpoints';
import type { UserLocation } from './store';

type NominatimAddress = Record<string, string | undefined>;

// Nominatim asks apps to identify themselves; a generic app name is enough.
const NOMINATIM_HEADERS = { 'User-Agent': 'DukanCloude-App/1.0', 'Accept-Language': 'en' };
const OLA_TIMEOUT_MS = 6000;

function cityFrom(addr: NominatimAddress) {
  return addr.city || addr.town || addr.municipality || addr.village || addr.state_district || addr.county || '';
}

/** Nominatim sometimes returns "110001;110002" or "110 001" — keeps the first clean 6-digit pincode. */
function cleanPincode(postcode: string | undefined) {
  return postcode
    ?.replace(/\s/g, '')
    .split(/[;,]/)
    .find((p) => /^\d{6}$/.test(p));
}

const round = (n: number) => Math.round(n * 10000) / 10000;

async function reverseNominatim(lat: number, lng: number): Promise<NominatimAddress> {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`, {
    headers: NOMINATIM_HEADERS,
  });
  return (await res.json())?.address ?? {};
}

/** Coordinates → colony, city + pincode. Throws a message the screen can show as-is. */
export async function locationAt(lat: number, lng: number): Promise<UserLocation> {
  try {
    const ola = await Promise.race([
      api.geo.reverse(lat, lng),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), OLA_TIMEOUT_MS)),
    ]);
    if (ola?.city) {
      return { city: ola.city, area: ola.area || undefined, pincode: ola.pincode || undefined, lat: round(lat), lng: round(lng) };
    }
  } catch {
    // Ola not configured, over its cap, down or slow — OpenStreetMap below
  }
  let addr: NominatimAddress;
  try {
    addr = await reverseNominatim(lat, lng);
  } catch {
    throw new Error('Could not detect your location — type your city instead.');
  }
  const city = cityFrom(addr);
  if (!city) throw new Error('Could not work out your city — type it instead.');
  const area = addr.suburb || addr.neighbourhood || addr.quarter || addr.residential;
  return {
    city,
    area: area && area !== city ? area : undefined,
    pincode: cleanPincode(addr.postcode),
    lat: round(lat),
    lng: round(lng),
  };
}

/** Asks for permission and reads the phone's position. Throws a message to show. */
export async function currentCoords(): Promise<{ lat: number; lng: number }> {
  const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error(
      canAskAgain
        ? 'Location permission was not given — type your city instead.'
        : 'Location is turned off for DukanCloude. Allow it in the phone Settings → Apps → DukanCloude → Permissions, or type your city.',
    );
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error("Your phone's Location is off — turn it on, or type your city.");
  }
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (last) return { lat: last.coords.latitude, lng: last.coords.longitude };
    throw new Error('Finding your location took too long — try again, or type your city.');
  }
}

/** The phone's position as a location for the picker. */
export async function detectLocation(): Promise<UserLocation> {
  const { lat, lng } = await currentCoords();
  return locationAt(lat, lng);
}

const CITY_LEVEL = new Set(['city', 'town', 'village', 'municipality', 'county', 'state_district', 'district', 'state']);

/**
 * A typed city or area → its city, colony and coordinates, so nearby towns (~25 km) match
 * too ("ganga nagar" → Ganga Nagar, Meerut). Falls back to the bare name when the lookup fails.
 */
export async function locateTypedCity(name: string, near?: UserLocation | null): Promise<UserLocation> {
  const typed = name.trim();
  try {
    const bias =
      near?.lat != null && near.lng != null
        ? `&viewbox=${near.lng - 0.4},${near.lat + 0.4},${near.lng + 0.4},${near.lat - 0.4}`
        : '';
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=1${bias}&q=${encodeURIComponent(typed)}`,
      { headers: NOMINATIM_HEADERS },
    );
    const hit = (await res.json())?.[0] as
      | { lat: string; lon: string; name?: string; addresstype?: string; address?: NominatimAddress }
      | undefined;
    if (hit) {
      const city = (hit.address && cityFrom(hit.address)) || typed;
      const area = hit.name && !CITY_LEVEL.has(hit.addresstype ?? '') && hit.name !== city ? hit.name : undefined;
      return {
        city,
        area,
        pincode: cleanPincode(hit.address?.postcode),
        lat: round(Number(hit.lat)),
        lng: round(Number(hit.lon)),
      };
    }
  } catch {
    // offline / rate-limited — the name alone is still useful
  }
  return { city: typed };
}

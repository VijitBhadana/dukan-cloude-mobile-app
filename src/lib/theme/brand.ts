// Admin-chosen brand colour — same maths as the website's frontend/lib/brand-theme.ts,
// so a colour picked in the admin panel's Theme page looks identical in the app.

import { darkTokens, lightTokens, type ThemeTokens, type Triplet } from './tokens';

export type GlowLevel = 'VIVID' | 'SUBTLE' | 'MINIMAL';
export const DEFAULT_GLOW: GlowLevel = 'VIVID';
/** Multiplier applied to every brand-tinted glow shadow, as on the website. */
export const GLOW_STRENGTH: Record<GlowLevel, number> = { VIVID: 1, SUBTLE: 0.45, MINIMAL: 0 };

type Rgb = [number, number, number];

const LIGHT_BG: Rgb = [255, 255, 255];
const DARK_BG: Rgb = [14, 18, 24];
const LIGHT_INK: Rgb = [255, 255, 255];
const DARK_INK: Rgb = [12, 20, 24];

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: Rgb, b: Rgb, amountOfB: number): Rgb {
  return a.map((v, i) => Math.round(v + (b[i] - v) * amountOfB)) as Rgb;
}

function luminance([r, g, b]: Rgb) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** White text on the brand colour, unless the colour is too light for it (yellow, pastel...). */
function inkFor(bg: Rgb): Rgb {
  return contrast(bg, LIGHT_INK) >= 3 ? LIGHT_INK : DARK_INK;
}

const triplet = (c: Rgb) => c.join(' ') as Triplet;

/** The website palette for this scheme, with the admin's brand colour applied when set. */
export function resolveTokens(scheme: 'light' | 'dark', brandHex: string | null | undefined): ThemeTokens {
  const base = scheme === 'dark' ? darkTokens : lightTokens;
  if (!isHexColor(brandHex)) return base;
  const brand = hexToRgb(brandHex);
  if (scheme === 'light') {
    return {
      ...base,
      brand: triplet(brand),
      'brand-soft': triplet(mix(brand, LIGHT_BG, 0.86)),
      'brand-ink': triplet(inkFor(brand)),
    };
  }
  // Very dark picks are lifted in dark mode so they stay visible on the dark background.
  const darkBrand = luminance(brand) < 0.12 ? mix(brand, LIGHT_BG, 0.35) : mix(brand, LIGHT_BG, 0.12);
  return {
    ...base,
    brand: triplet(darkBrand),
    'brand-soft': triplet(mix(darkBrand, DARK_BG, 0.8)),
    'brand-ink': triplet(inkFor(darkBrand)),
  };
}

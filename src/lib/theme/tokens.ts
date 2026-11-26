// Exact copy of the website's design tokens (frontend/app/globals.css `:root` and `.dark`).
// Each value is an "R G B" triplet, like the CSS variables, so Tailwind classes such as
// `bg-brand/10` keep working with opacity. Change them here and in globals.css together.

export type Triplet = `${number} ${number} ${number}`;

export type ThemeTokens = {
  bg: Triplet;
  surface: Triplet;
  'surface-hover': Triplet;
  border: Triplet;
  ink: Triplet;
  'ink-muted': Triplet;
  brand: Triplet;
  'brand-soft': Triplet;
  'brand-ink': Triplet;
  accent: Triplet;
  'accent-soft': Triplet;
};

export const lightTokens: ThemeTokens = {
  bg: '246 247 249', //            #F6F7F9
  surface: '255 255 255', //       #FFFFFF
  'surface-hover': '240 242 245', // #F0F2F5
  border: '226 230 235', //        #E2E6EB
  ink: '24 28 34', //              #181C22
  'ink-muted': '100 110 122', //   #646E7A
  brand: '0 122 255', //           #007AFF vivid blue
  'brand-soft': '219 234 254', //  #DBEAFE
  'brand-ink': '255 255 255',
  accent: '199 125 46', //         #C77D2E muted marigold
  'accent-soft': '245 231 214', // #F5E7D6
};

export const darkTokens: ThemeTokens = {
  bg: '14 18 24', //               #0E1218
  surface: '22 27 35', //          #161B23
  'surface-hover': '30 36 45', //  #1E242D
  border: '41 48 58', //           #29303A
  ink: '230 233 238', //           #E6E9EE
  'ink-muted': '148 158 170', //   #949EAA
  brand: '92 163 191', //          #5CA3BF lighter teal for dark bg contrast
  'brand-soft': '26 44 52', //     dark teal wash
  'brand-ink': '12 20 24',
  accent: '224 154 78', //         #E09A4E
  'accent-soft': '46 36 24', //    dark marigold wash
};

/** "0 122 255" → "rgb(0, 122, 255)", with optional alpha — for places a className can't reach. */
export function rgb(triplet: Triplet, alpha = 1): string {
  const [r, g, b] = triplet.split(' ');
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

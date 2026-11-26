// Same checks as the website's sign-up form (frontend/lib/seller-kyc.ts + lib/delivery.ts),
// so a mistyped Aadhaar / GST / PAN / licence is caught before submitting.
// The backend checks everything again.

const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function isValidAadhaar(digits: string) {
  if (!/^[2-9]\d{11}$/.test(digits)) return false;
  let c = 0;
  digits
    .split('')
    .reverse()
    .forEach((ch, i) => {
      c = VERHOEFF_D[c][VERHOEFF_P[i % 8][Number(ch)]];
    });
  return c === 0;
}

/** "1234 5678 9012" */
export function formatAadhaar(digits: string) {
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function isValidGstin(gstin: string) {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  const state = Number(gstin.slice(0, 2));
  if (!((state >= 1 && state <= 38) || state === 97 || state === 99)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = GSTIN_CHARS.indexOf(gstin[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36] === gstin[14];
}

const PAN_HOLDER_TYPES = 'ABCFGHJLPT';

export function isValidPan(pan: string) {
  return /^[A-Z]{5}\d{4}[A-Z]$/.test(pan) && PAN_HOLDER_TYPES.includes(pan[3]) && pan.slice(5, 9) !== '0000';
}

/** Why this PAN can't be accepted for this seller, or null if it's fine. */
export function panProblem(pan: string, name: string, gstin: string) {
  if (!isValidPan(pan)) return 'This is not a valid PAN — it looks like "ABCPE1234F" on your PAN card.';
  if (gstin.length === 15 && gstin.slice(2, 12) !== pan) return 'This PAN does not match your GST number.';
  const words = name.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  if (pan[3] === 'P' && words.length > 1 && !words.some((w) => w[0] === pan[4])) {
    return `The 5th letter of a personal PAN is your surname's first letter — it doesn't match "${name.trim()}".`;
  }
  return null;
}

export type SellerTaxIdRule = 'EITHER' | 'BOTH_OPTIONAL' | 'BOTH_REQUIRED' | 'GST_REQUIRED' | 'PAN_REQUIRED';
export const DEFAULT_TAX_ID_RULE: SellerTaxIdRule = 'EITHER';

export const VEHICLE_TYPES = [
  { value: 'BIKE', label: 'Motorcycle' },
  { value: 'SCOOTER', label: 'Scooter' },
  { value: 'BICYCLE', label: 'Bicycle' },
  { value: 'E_RICKSHAW', label: 'E-rickshaw' },
  { value: 'AUTO', label: 'Auto' },
  { value: 'CAR', label: 'Car' },
] as const;

export function isValidLicense(value: string) {
  return /^[A-Z]{2}\d{2}[0-9A-Z]{9,13}$/.test(value);
}

export function isValidVehicleNumber(value: string) {
  return /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(value) || /^\d{2}BH\d{4}[A-Z]{1,2}$/.test(value);
}

/** Keeps only capital letters and digits — for GST, PAN, licence and vehicle numbers. */
export const upperAlnum = (value: string, max: number) => value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, max);
export const digitsOnly = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);

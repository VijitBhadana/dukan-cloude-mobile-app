// Home-page presentation for each Cloude and the per-category colours — copied from the
// website (frontend/components/cloude-card.tsx `cardStyles` and category-tones.ts).

import { getCloudeBySlug } from './cloudes-data';

export type CloudeCardStyle = {
  title: string;
  blurb: string;
  /** Lucide icon name (rendered by components/browse/icon.tsx). */
  icon: string;
  /** Unsplash photo (no query string) or a bundled asset key. */
  image: string;
  tags: [string, string];
  badge?: string;
};

export const CLOUDE_CARD_STYLES: Record<string, CloudeCardStyle> = {
  shopping: {
    title: 'Shopping',
    blurb: 'Grocery, daily retail, fashion, gadgets and home essentials.',
    icon: 'ShoppingBag',
    badge: 'HOT',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8',
    tags: ['Grocery', 'Fashion'],
  },
  food: {
    title: 'Food & Tiffins',
    blurb: 'Restaurants, home cloud kitchens, daily tiffins & street bites.',
    icon: 'UtensilsCrossed',
    badge: 'POPULAR',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
    tags: ['Restaurants', 'Tiffins'],
  },
  skill: {
    title: 'Skill & Servicing',
    blurb: 'Electricians, AC mistris, plumbers, carpenters & repairs.',
    icon: 'Zap',
    badge: 'FAST',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e',
    tags: ['Electricians', 'AC repair'],
  },
  software: {
    title: 'Jobs & Freelance',
    blurb: 'Local shop staff, sales hiring, delivery executives & coders.',
    icon: 'Briefcase',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f',
    tags: ['Local jobs', 'Freelance'],
  },
  financing: {
    title: 'Financing',
    blurb: 'Business loans, gold loans, tax consultants & GST filings.',
    icon: 'BadgeIndianRupee',
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c',
    tags: ['Loans', 'GST & tax'],
  },
  booking: {
    title: 'Booking',
    blurb: 'Travel taxis, tempo travellers, bus tickets & driver hire.',
    icon: 'CalendarCheck',
    // The website uses its own collage (/booking-cloude-cover.jpg); same scene from Unsplash here.
    image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828',
    tags: ['Taxis', 'Bus tickets'],
  },
  wedding: {
    title: 'Wedding',
    blurb: 'Banquet lawns, pandits, mehondi, photography & DJ sound.',
    icon: 'Heart',
    image: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6',
    tags: ['Banquets', 'Photography'],
  },
  property: {
    title: 'Property',
    blurb: '1/2/3BHK flats, plots, commercial shops & student PG rooms.',
    icon: 'Home',
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2',
    tags: ['Flats', 'PG rooms'],
  },
  rent: {
    title: 'Rent Anything',
    blurb: 'Furniture on rent, power generators, DSLR cameras & tools.',
    icon: 'Wrench',
    image: 'https://images.unsplash.com/photo-1567016432779-094069958ea5',
    tags: ['Furniture', 'Cameras'],
  },
  manufacturing: {
    title: 'Mini Factory',
    blurb: 'Small scale manufacturing, packing, textiles & crafts.',
    icon: 'Factory',
    image: 'https://images.unsplash.com/photo-1601058268499-e52658b8bb88',
    tags: ['Textiles', 'Crafts'],
  },
  education: {
    title: 'Education',
    blurb: 'Home tutors (CBSE/ICSE), JEE coaching, dance & music.',
    icon: 'GraduationCap',
    image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644',
    tags: ['Tutors', 'Coaching'],
  },
  agriculture: {
    title: 'Agriculture & Farmer',
    blurb: 'Farm seeds, mandi fresh vegetables, tractors & fertilizer.',
    icon: 'Sprout',
    image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9',
    tags: ['Seeds', 'Tractors'],
  },
  'clinic-doctors': {
    title: 'Clinic & Doctors',
    blurb: 'Physicians, dental care, physiotherapy & diagnostic labs.',
    icon: 'Stethoscope',
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d',
    tags: ['Doctors', 'Labs'],
  },
  'sports-fitness-gym': {
    title: 'Sports & Fitness',
    blurb: 'Gym memberships, badminton, yoga trainers & sports gear.',
    icon: 'Dumbbell',
    // The website uses its own collage (/sports-cloude-cover.jpg).
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
    tags: ['Gym', 'Yoga'],
  },
};

export const FALLBACK_LISTING_IMAGE = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8';

/**
 * Appends Unsplash-style resize params — but not to a data: URL (shop photos are stored
 * that way), which isn't a queryable endpoint.
 */
export function withImageParams(src: string, params: string) {
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('file:')) return src;
  return `${src}${src.includes('?') ? '&' : '?'}${params}`;
}

// One colour per category group of a Cloude (website: category-tones.ts) — the category
// chip's icon tint and the shop card's tag + avatar use the same one.
const TONES = [
  { light: '#10B981', dark: '#34D399' }, // emerald
  { light: '#F59E0B', dark: '#FBBF24' }, // amber
  { light: '#0EA5E9', dark: '#38BDF8' }, // sky
  { light: '#8B5CF6', dark: '#A78BFA' }, // violet
  { light: '#F97316', dark: '#FB923C' }, // orange
  { light: '#6366F1', dark: '#818CF8' }, // indigo
  { light: '#EC4899', dark: '#F472B6' }, // pink
  { light: '#14B8A6', dark: '#2DD4BF' }, // teal
  { light: '#F43F5E', dark: '#FB7185' }, // rose
  { light: '#65A30D', dark: '#A3E635' }, // lime
];

export type CategoryTone = (typeof TONES)[number];

/** The tone for a category (by name or slug): its group's position, or a stable pick from the name. */
export function categoryTone(cloudeSlug: string | undefined, category: string): CategoryTone {
  const groups = cloudeSlug ? getCloudeBySlug(cloudeSlug)?.groups : undefined;
  const key = category.trim().toLowerCase();
  const gi = groups?.findIndex((g) => g.items.some((it) => it.slug === key || it.name.toLowerCase() === key)) ?? -1;
  if (gi >= 0) return TONES[gi % TONES.length];
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

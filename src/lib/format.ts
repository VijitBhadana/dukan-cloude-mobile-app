// Small text formatters shared by the browsing screens — same wording as the website.

const UNIT_SUFFIX: Record<string, string> = {
  PER_HOUR: '/hr',
  PER_DAY: '/day',
  PER_NIGHT: '/night',
  PER_ROOM_NIGHT: '/room/night',
  PER_PERSON: '/person',
  PER_MONTH: '/mo',
  PER_YEAR: '/yr',
  PER_KM: '/km',
};

/** "₹1,200/day", or "Contact for price" (website: live-shop-card.tsx priceText). */
export function shortPrice(p: { price: string | number | null; priceType: string; priceUnit?: string | null }) {
  if (p.priceType === 'CONTACT_FOR_PRICE' || p.price == null) return 'Contact for price';
  return `₹${Number(p.price).toLocaleString('en-IN')}${(p.priceUnit && UNIT_SUFFIX[p.priceUnit]) ?? ''}`;
}

/** "Just now", "5 mins ago", "3 days ago"... (website: live-shop-card.tsx timeAgo). */
export function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return mins <= 1 ? 'Just now' : `${mins} mins ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
}

/** Posted in the last 24 hours — the website's "New" tag. */
export function isNew(iso: string) {
  return Date.now() - new Date(iso).getTime() < 24 * 60 * 60 * 1000;
}

export function shopName(l: { shopName?: string | null; title: string }) {
  return l.shopName || l.title;
}

/** "Shopping Cloude" → "Shopping". */
export function shortCloudeName(name: string) {
  return name.replace(' Cloude', '');
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Order helpers shared by the buyer's "My orders" and the seller's orders (website: the
// bucket-list page and shop-orders-section.tsx).

import { CalendarCheck, Store, Truck, Utensils, Wrench, type LucideIcon } from 'lucide-react-native';
import type { OrderChannel, OrderStatus } from './api/types';

export const CHANNEL_ICON: Record<OrderChannel, LucideIcon> = {
  TAKEAWAY: Store,
  DELIVERY: Truck,
  DINE_IN: Utensils,
  SERVICE: Wrench,
  BOOKING: CalendarCheck,
};

const clock = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—');
const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "Pickup by 5:30 pm", "Booking for 3 Dec 2026", the delivery address... */
export function channelText(o: { channel: OrderChannel; pickupEta: string | null; address: string | null }, viewer: 'buyer' | 'seller' = 'buyer') {
  switch (o.channel) {
    case 'BOOKING':
      return viewer === 'seller'
        ? o.pickupEta
          ? `Booking date: ${day(o.pickupEta)}`
          : 'Purchase enquiry'
        : `Booking${o.pickupEta ? ` for ${day(o.pickupEta)}` : ''}`;
    case 'TAKEAWAY':
      return viewer === 'seller' ? `Promised pickup: ${clock(o.pickupEta)}` : `Pickup by ${clock(o.pickupEta)}`;
    case 'DELIVERY':
      return o.address ?? 'Delivery';
    default:
      return viewer === 'seller' ? `Promised arrival: ${clock(o.pickupEta)}` : `Arriving by ${clock(o.pickupEta)}`;
  }
}

export function statusLabel(status: OrderStatus) {
  return status === 'NO_SHOW' ? 'Missed' : status.charAt(0) + status.slice(1).toLowerCase();
}

export const STATUS_CLASS: Record<OrderStatus, { box: string; text: string }> = {
  PENDING: { box: 'bg-brand-soft', text: 'text-brand' },
  COMPLETED: { box: 'bg-emerald-500/10', text: 'text-emerald-600' },
  NO_SHOW: { box: 'bg-accent-soft', text: 'text-accent' },
};

export function orderDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

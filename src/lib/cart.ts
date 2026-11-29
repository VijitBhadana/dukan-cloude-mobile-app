// The buyer's cart ("bucket list" on the website) — GET/POST/PATCH/DELETE /cart, plus the
// same totals and checkout rules as frontend/app/bucket-list/page.tsx and cart-context.tsx.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api/endpoints';
import type { BookingDetails, CartItem } from './api/types';
import { useAuth } from './auth/store';
import {
  bookingPriceLine,
  bookingUnits,
  effectivePriceUnit,
  getBookingKind,
  priceUnitSuffix,
  type BookingKind,
} from './domain/booking-details';
import { CLINIC_CLOUDE_SLUG } from './domain/clinic-details';
import { EDUCATION_CLOUDE_SLUG } from './domain/education-details';
import { transportQuote } from './domain/transport-details';

export const CART_KEY = ['cart'];
export const ME_KEY = ['users', 'me'];

/** Only buyer accounts have a cart (sellers and delivery partners don't buy). */
export function useIsBuyer() {
  const user = useAuth((s) => s.user);
  return !!user && user.role === 'BUYER';
}

export function useCart() {
  const isBuyer = useIsBuyer();
  return useQuery({ queryKey: CART_KEY, queryFn: api.cart.list, enabled: isBuyer, staleTime: 15_000 });
}

/** Suspension and the one-time COD warning come from /users/me. */
export function useMe() {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: ME_KEY, queryFn: api.users.me, enabled: !!user, staleTime: 30_000 });
}

export function useCartCount() {
  const { data } = useCart();
  return data?.reduce((n, i) => n + i.quantity, 0) ?? 0;
}

export function useCartActions() {
  const qc = useQueryClient();
  const reload = () => qc.invalidateQueries({ queryKey: CART_KEY });

  const add = useMutation({
    mutationFn: ({ productId, bookingDetails }: { productId: string; bookingDetails?: BookingDetails }) =>
      api.cart.add(productId, 1, bookingDetails),
    onSettled: reload,
  });

  // Quantity and remove update the list straight away; a failure reloads it from the server.
  const setQuantity = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) => api.cart.setQuantity(productId, quantity),
    onMutate: ({ productId, quantity }) => {
      qc.setQueryData<CartItem[]>(CART_KEY, (prev) =>
        quantity < 1 ? prev?.filter((i) => i.productId !== productId) : prev?.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
      );
    },
    onError: reload,
  });

  const remove = useMutation({
    mutationFn: (productId: string) => api.cart.remove(productId),
    onMutate: (productId) => {
      qc.setQueryData<CartItem[]>(CART_KEY, (prev) => prev?.filter((i) => i.productId !== productId));
    },
    onError: reload,
  });

  return { add, setQuantity, remove, reload };
}

export function bookingKindOf(item: CartItem): BookingKind | null {
  return getBookingKind(item.product.listing.cloude?.slug, item.product.listing.category?.slug);
}

/** A booking's unit price and what it's per — Agriculture transport's depends on the chosen service. */
function bookingPricing(item: CartItem, kind: BookingKind) {
  const plain = { unitPrice: Number(item.product.price ?? 0), priceUnit: effectivePriceUnit(kind, item.product.priceUnit) };
  return kind === 'TRANSPORT' ? (transportQuote(item.product.transportDetails, item.bookingDetails?.service) ?? plain) : plain;
}

/** What a line costs: price × quantity, or price × rooms × nights etc. for bookings. */
export function lineTotal(item: CartItem) {
  const kind = bookingKindOf(item);
  if (!kind) return Number(item.product.price ?? 0) * item.quantity;
  const { unitPrice, priceUnit } = bookingPricing(item, kind);
  return unitPrice * bookingUnits(priceUnit, item.bookingDetails ?? {});
}

/** The price line under a cart item. */
export function cartPriceText(item: CartItem) {
  if (item.product.priceType === 'CONTACT_FOR_PRICE') return 'Contact for price';
  const kind = bookingKindOf(item);
  if (!kind) return `₹${Number(item.product.price).toLocaleString('en-IN')} each`;
  const { unitPrice, priceUnit } = bookingPricing(item, kind);
  return item.bookingDetails ? bookingPriceLine(unitPrice, priceUnit, item.bookingDetails) : `₹${unitPrice} ${priceUnitSuffix(kind, priceUnit)}`;
}

export type CartSummary = ReturnType<typeof summarizeCart>;

/** Everything checkout needs to know about the cart (website: bucket-list `cart` memo). */
export function summarizeCart(items: CartItem[]) {
  const groups = new Map<string, CartItem[]>();
  for (const item of items) {
    const key = item.product.listing.id;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const kinds = items.map(bookingKindOf);
  return {
    groups: Array.from(groups.entries()),
    grandTotal: items.reduce((sum, item) => sum + lineTotal(item), 0),
    isFoodOrder: items.length > 0 && items.every((item) => item.product.listing.cloude?.slug === 'food'),
    hasFoodItems: items.some((item) => item.product.listing.cloude?.slug === 'food'),
    // Skill on-site services, doctor appointments and Education enrolments / sessions.
    isServiceOrder:
      items.length > 0 &&
      items.every(
        (item) =>
          item.product.isService && ['skill', CLINIC_CLOUDE_SLUG, EDUCATION_CLOUDE_SLUG].includes(item.product.listing.cloude?.slug ?? ''),
      ),
    missingBookingDetails: items.some((item, i) => kinds[i] && !item.bookingDetails),
    isBookingOrder: items.length > 0 && kinds.every(Boolean),
    hasBookingItems: kinds.some(Boolean),
    // Rentals are handed over before any counter payment would happen — online only.
    hasRentItems: kinds.includes('RENT'),
  };
}

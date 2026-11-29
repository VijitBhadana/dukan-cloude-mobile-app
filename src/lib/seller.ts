// The seller's own shops and their orders (website: my-shops-menu.tsx, shop-orders-section.tsx).

import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from './api/endpoints';
import type { MyListing, ShopOrder } from './api/types';
import { useAuth } from './auth/store';

export const MY_SHOPS_KEY = ['listings', 'mine'];
const ORDER_POLL_MS = 20_000;

export function useMyShops() {
  const user = useAuth((s) => s.user);
  return useQuery({ queryKey: MY_SHOPS_KEY, queryFn: api.listings.mine, enabled: user?.role === 'SELLER' });
}

export type ShopOrderRow = ShopOrder & { shop: Pick<MyListing, 'id' | 'shopName' | 'title'> };

/** Every order across the seller's shops, newest first — refreshed while one is still open. */
export function useAllShopOrders(shops: MyListing[] | undefined) {
  const results = useQueries({
    queries: (shops ?? []).map((shop) => ({
      queryKey: ['orders', 'shop', shop.id],
      queryFn: () => api.orders.shopOrders(shop.id),
      refetchInterval: ORDER_POLL_MS,
    })),
  });

  const loading = results.some((r) => r.isPending);
  const error = results.some((r) => r.isError);
  const dataKey = results.map((r) => r.dataUpdatedAt).join(',');
  const orders = useMemo<ShopOrderRow[]>(() => {
    const rows: ShopOrderRow[] = [];
    results.forEach((r, i) => {
      const shop = shops?.[i];
      if (!shop || !r.data) return;
      for (const o of r.data) rows.push({ ...o, shop: { id: shop.id, shopName: shop.shopName, title: shop.title } });
    });
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, shops]);

  return { orders, loading, error, refetch: () => Promise.all(results.map((r) => r.refetch())) };
}

/** Today's orders, open orders and sales — the dashboard numbers (completed orders count as sales). */
export function sellerStats(orders: ShopOrder[]) {
  const today = new Date().toDateString();
  const completed = orders.filter((o) => o.status === 'COMPLETED');
  return {
    todayOrders: orders.filter((o) => new Date(o.createdAt).toDateString() === today).length,
    pending: orders.filter((o) => o.status === 'PENDING').length,
    completed: completed.length,
    sales: completed.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    todaySales: completed.filter((o) => new Date(o.createdAt).toDateString() === today).reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
  };
}

/** Booking orders carry the buyer's booking details. */
export const isBookingOrder = (o: ShopOrder) => o.items.some((it) => it.bookingDetails);

export const LISTING_STATUS: Record<string, { label: string; dot: string }> = {
  ACTIVE: { label: 'Live', dot: 'bg-emerald-400' },
  DRAFT: { label: 'Draft', dot: 'bg-amber-400' },
  BOOKED: { label: 'Booked', dot: 'bg-brand' },
  SOLD: { label: 'Sold', dot: 'bg-zinc-400' },
  EXPIRED: { label: 'Expired', dot: 'bg-zinc-400' },
  REMOVED: { label: 'Removed', dot: 'bg-red-400' },
};

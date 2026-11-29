import { router } from 'expo-router';
import { ClipboardList, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, EmptyState, Skeleton } from '@/components/browse/parts';
import { SellerOrderCard } from '@/components/shop/seller-order-card';
import { Button } from '@/components/ui/button';
import { Heading, MutedText } from '@/components/ui/text';
import { useAllShopOrders, useMyShops, type ShopOrderRow } from '@/lib/seller';
import { useTheme } from '@/lib/theme/theme-provider';

type Filter = 'OPEN' | 'DELIVERY' | 'DONE' | 'ALL';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'DELIVERY', label: 'Delivery' },
  { value: 'DONE', label: 'Completed' },
  { value: 'ALL', label: 'All' },
];

/** Orders across all the seller's shops (website: each shop page's orders sections). */
export default function SellerOrders() {
  const { colors } = useTheme();
  const shops = useMyShops();
  const { orders, loading, error, refetch } = useAllShopOrders(shops.data);
  const [filter, setFilter] = useState<Filter>('OPEN');
  const [shopId, setShopId] = useState<string | null>(null);

  const shown = useMemo(() => {
    let list: ShopOrderRow[] = shopId ? orders.filter((o) => o.shop.id === shopId) : orders;
    if (filter === 'OPEN') list = list.filter((o) => o.status === 'PENDING');
    if (filter === 'DELIVERY') list = list.filter((o) => o.deliveryStatus);
    if (filter === 'DONE') list = list.filter((o) => o.status !== 'PENDING');
    return list;
  }, [orders, filter, shopId]);

  const noShops = !shops.isPending && (shops.data ?? []).length === 0;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <FlatList
        data={noShops ? [] : shown}
        keyExtractor={(o) => o.id}
        renderItem={({ item }) => <SellerOrderCard order={item} showShop={(shops.data?.length ?? 0) > 1} />}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponent={
          <View className="mb-4 gap-3">
            <Heading>Orders</Heading>
            <View className="flex-row flex-wrap gap-2">
              {FILTERS.map((f) => (
                <Chip key={f.value} label={f.label} active={filter === f.value} onPress={() => setFilter(f.value)} />
              ))}
            </View>
            {(shops.data?.length ?? 0) > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                <Chip label="All shops" active={!shopId} onPress={() => setShopId(null)} />
                {shops.data!.map((s) => (
                  <Chip key={s.id} label={s.shopName || s.title} active={shopId === s.id} onPress={() => setShopId(shopId === s.id ? null : s.id)} />
                ))}
              </ScrollView>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          noShops ? (
            <EmptyState
              icon={ClipboardList}
              title="No shop yet"
              text="Open a shop first — its orders show up here."
              action={<Button title="Open a shop" className="w-48" icon={<Plus size={17} color={colors['brand-ink']} />} onPress={() => router.push('/seller/new-shop')} />}
            />
          ) : loading || shops.isPending ? (
            <View className="gap-3">
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </View>
          ) : error ? (
            <EmptyState title="Couldn't load orders" action={<Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />} />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title={filter === 'OPEN' ? 'No open orders' : 'Nothing here'}
              text={filter === 'OPEN' ? 'New orders from buyers show up here.' : undefined}
            />
          )
        }
        ListFooterComponent={shown.length ? <MutedText className="mt-4 text-center text-[11px]">Orders refresh by themselves every few seconds.</MutedText> : undefined}
        contentContainerClassName="p-4 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              void shops.refetch();
              void refetch();
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      />
    </SafeAreaView>
  );
}

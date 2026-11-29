import { router } from 'expo-router';
import { ClipboardList, IndianRupee, Package, Plus, ShoppingBag, Store, TrendingUp } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, SectionHeader, Skeleton } from '@/components/browse/parts';
import { SellerOrderCard } from '@/components/shop/seller-order-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';
import { MutedText, Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth/store';
import { sellerStats, useAllShopOrders, useMyShops } from '@/lib/seller';
import { useTheme } from '@/lib/theme/theme-provider';

function Stat({ icon: Icon, label, value }: { icon: typeof Store; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <Card className="min-w-[46%] flex-1 p-3.5">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-brand-soft">
        <Icon size={17} color={colors.brand} />
      </View>
      <Text className="mt-2.5 font-display-extrabold text-xl">{value}</Text>
      <MutedText className="text-xs">{label}</MutedText>
    </Card>
  );
}

/** Seller home: today's orders, sales, open orders, shops — and the latest orders. */
export default function SellerDashboard() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const shops = useMyShops();
  const { orders, loading, refetch } = useAllShopOrders(shops.data);
  const stats = sellerStats(orders);
  const productCount = (shops.data ?? []).reduce((n, s) => n + (s._count?.products ?? 0), 0);
  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView
        contentContainerClassName="p-4 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={shops.isRefetching}
            onRefresh={() => {
              void shops.refetch();
              void refetch();
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        <Logo size={30} />
        <Text className="mt-5 font-display-extrabold text-2xl">Namaste{firstName ? `, ${firstName}` : ''} 👋</Text>
        <MutedText className="mt-1">{"Here's how your dukan is doing."}</MutedText>

        {shops.isPending ? (
          <View className="mt-5 flex-row flex-wrap gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 min-w-[46%] flex-1 rounded-2xl" />
            ))}
          </View>
        ) : (shops.data ?? []).length === 0 ? (
          <View className="mt-6">
            <EmptyState
              icon={Store}
              title="Open your first shop"
              text="Pick a Cloude and a category, add your details and go live — buyers near you can then order from you."
              action={<Button title="Open a shop" className="w-48" icon={<Plus size={17} color={colors['brand-ink']} />} onPress={() => router.push('/seller/new-shop')} />}
            />
          </View>
        ) : (
          <>
            <View className="mt-5 flex-row flex-wrap gap-3">
              <Stat icon={ShoppingBag} label="Orders today" value={loading ? '…' : String(stats.todayOrders)} />
              <Stat icon={ClipboardList} label="Open orders" value={loading ? '…' : String(stats.pending)} />
              <Stat icon={IndianRupee} label="Total sales" value={loading ? '…' : `₹${stats.sales.toLocaleString('en-IN')}`} />
              <Stat icon={TrendingUp} label="Sales today" value={loading ? '…' : `₹${stats.todaySales.toLocaleString('en-IN')}`} />
              <Stat icon={Store} label="Shops" value={String(shops.data?.length ?? 0)} />
              <Stat icon={Package} label="Products & services" value={String(productCount)} />
            </View>
            <MutedText className="mt-2 text-[11px]">Sales count orders the buyer marked as received.</MutedText>

            <View className="mt-5 flex-row gap-3">
              <Button className="flex-1" title="Open a shop" icon={<Plus size={17} color={colors['brand-ink']} />} onPress={() => router.push('/seller/new-shop')} />
              <Button className="flex-1" title="My shops" variant="outline" icon={<Store size={17} color={colors.ink} />} onPress={() => router.navigate('/(seller)/shop')} />
            </View>

            <View className="mt-8">
              <SectionHeader title="Latest orders" action={orders.length ? 'See all' : undefined} onAction={() => router.navigate('/(seller)/orders')} />
              {loading ? (
                <Skeleton className="h-28 rounded-2xl" />
              ) : orders.length === 0 ? (
                <EmptyState icon={ClipboardList} title="No orders yet" text="Orders from buyers show up here as soon as they're placed." />
              ) : (
                <View className="gap-3">
                  {orders.slice(0, 3).map((o) => (
                    <SellerOrderCard key={o.id} order={o} showShop />
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

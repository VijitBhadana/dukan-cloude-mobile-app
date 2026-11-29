import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LogIn, NotebookPen, Package, Store } from 'lucide-react-native';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, Skeleton } from '@/components/browse/parts';
import { BookingSummary } from '@/components/shop/booking-summary';
import { DeliveryCard } from '@/components/shop/delivery-card';
import { OrderRating } from '@/components/shop/order-rating';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import type { BuyerOrder } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { cn } from '@/lib/cn';
import { orderItemLine } from '@/lib/domain/booking-details';
import { CHANNEL_ICON, channelText, orderDateTime, statusLabel, STATUS_CLASS } from '@/lib/orders';
import { useTheme } from '@/lib/theme/theme-provider';

const DELIVERY_POLL_MS = 15_000;

/** "My orders" (website: bucket-list page, orders half) — status, delivery progress, receive, rate. */
export default function OrdersScreen() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const isBuyer = user?.role === 'BUYER';
  const orders = useQuery({
    queryKey: ['orders', 'mine'],
    queryFn: api.orders.mine,
    enabled: isBuyer,
    // While a delivery is on its way, keep its status and partner fresh.
    refetchInterval: (q) =>
      q.state.data?.some((o) => o.status === 'PENDING' && o.deliveryStatus && o.deliveryStatus !== 'DELIVERED') ? DELIVERY_POLL_MS : false,
  });
  const receive = useMutation({
    mutationFn: (orderId: string) => api.orders.receive(orderId),
    onSettled: () => qc.invalidateQueries({ queryKey: ['orders', 'mine'] }),
  });

  if (!user || !isBuyer) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="p-4">
          <Heading>My orders</Heading>
          <View className="mt-6">
            {user ? (
              <MutedText>Orders are placed from buyer accounts.</MutedText>
            ) : (
              <EmptyState
                icon={Package}
                title="Your orders show up here"
                text="Log in to place orders and follow them."
                action={<Button title="Log in" className="w-40" icon={<LogIn size={17} color={colors['brand-ink']} />} onPress={() => router.push('/(auth)/login')} />}
              />
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  function renderOrder({ item: order }: { item: BuyerOrder }) {
    const Icon = CHANNEL_ICON[order.channel];
    const status = STATUS_CLASS[order.status];
    const shop = order.shopName || order.listing?.shopName || order.listing?.title || 'Deleted shop';
    return (
      <Card className="p-4">
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
            <Store size={14} color={colors.brand} />
            <Text
              className="shrink font-body-semibold text-sm"
              numberOfLines={1}
              onPress={order.listing ? () => router.push({ pathname: '/listing/[id]', params: { id: order.listing!.id } }) : undefined}
            >
              {shop}
            </Text>
          </View>
          <View className={cn('rounded-full px-2.5 py-1', status.box)}>
            <Text className={cn('font-body-semibold text-[11px]', status.text)}>{statusLabel(order.status)}</Text>
          </View>
        </View>
        <MutedText className="mt-0.5 text-[11px]">{orderDateTime(order.createdAt)}</MutedText>

        <View className="mt-2 gap-1">
          {order.items.map((it) => (
            <View key={it.id}>
              <MutedText className="text-xs">{orderItemLine(it)}</MutedText>
              <BookingSummary details={it.bookingDetails} className="mt-1.5" />
            </View>
          ))}
        </View>

        <View className="mt-2 flex-row flex-wrap items-center gap-x-4 gap-y-1">
          <View className="max-w-full flex-row items-center gap-1">
            <Icon size={12} color={colors['ink-muted']} />
            <MutedText className="shrink text-xs" numberOfLines={2}>
              {channelText(order)}
            </MutedText>
          </View>
          <MutedText className="text-xs">
            {order.paymentMethod === 'COD' ? 'Cash on delivery' : order.paymentStatus === 'PAID' ? 'Paid online' : 'Online payment'}
          </MutedText>
          <Text className="font-body-semibold text-xs">₹{order.totalAmount}</Text>
        </View>

        {order.note ? (
          <View className="mt-2 flex-row items-start gap-1">
            <NotebookPen size={12} color={colors['ink-muted']} style={{ marginTop: 2 }} />
            <MutedText className="flex-1 text-xs">Note: {order.note}</MutedText>
          </View>
        ) : null}

        {order.deliveryStatus ? <DeliveryCard order={order} viewer="buyer" /> : null}

        {order.status === 'PENDING' ? (
          <Button
            className="mt-3 h-10"
            variant="outline"
            title={order.channel === 'BOOKING' ? 'Mark as completed' : 'Mark as received'}
            loading={receive.isPending && receive.variables === order.id}
            onPress={() => receive.mutate(order.id)}
          />
        ) : null}
        {order.status === 'COMPLETED' && order.listing ? <OrderRating orderId={order.id} initialRating={order.myRating} /> : null}
      </Card>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <FlatList
        data={orders.data ?? []}
        keyExtractor={(o) => o.id}
        renderItem={renderOrder}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponent={
          <View className="mb-4 flex-row items-center gap-2">
            <Package size={22} color={colors.brand} />
            <Heading>My orders</Heading>
          </View>
        }
        ListEmptyComponent={
          orders.isPending ? (
            <View className="gap-3">
              {[0, 1].map((i) => (
                <Card key={i} className="gap-2 p-4">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-3 w-56" />
                </Card>
              ))}
            </View>
          ) : orders.isError ? (
            <EmptyState title="Couldn't load your orders" action={<Button title="Try again" variant="outline" className="w-40" onPress={() => orders.refetch()} />} />
          ) : (
            <EmptyState
              icon={Package}
              title="No orders yet"
              text="Orders you place from your bucket list show up here."
              action={<Button title="Browse shops" className="w-44" onPress={() => router.navigate('/(buyer)/home')} />}
            />
          )
        }
        contentContainerClassName="p-4 pb-10"
        refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      />
    </SafeAreaView>
  );
}

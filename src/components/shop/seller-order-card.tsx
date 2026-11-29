import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertOctagon, NotebookPen, Store } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { cn } from '@/lib/cn';
import { orderItemLine } from '@/lib/domain/booking-details';
import { CHANNEL_ICON, channelText, orderDateTime, statusLabel, STATUS_CLASS } from '@/lib/orders';
import type { ShopOrderRow } from '@/lib/seller';
import { useTheme } from '@/lib/theme/theme-provider';
import { Card } from '../ui/card';
import { MutedText, Text } from '../ui/text';
import { BookingSummary } from './booking-summary';
import { DeliveryCard } from './delivery-card';

/**
 * One order as the shop sees it (website: shop-orders-section.tsx). A Cash-on-Delivery order the
 * buyer didn't collect can be reported once the promised time has passed.
 */
export function SellerOrderCard({ order, showShop }: { order: ShopOrderRow; showShop?: boolean }) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const Icon = CHANNEL_ICON[order.channel];
  const status = STATUS_CLASS[order.status];
  const eligible = order.channel === 'DELIVERY' || (order.pickupEta && new Date(order.pickupEta) < new Date());

  const noShow = useMutation({
    mutationFn: () => api.orders.markNoShow(order.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders', 'shop', order.shop.id] }),
    onError: (err) => Alert.alert('Could not report this order', err instanceof ApiError ? err.message : 'Please try again.'),
  });

  function confirmNoShow() {
    Alert.alert('Buyer did not come?', 'The buyer gets a warning; a repeat no-show suspends their account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report no-show', style: 'destructive', onPress: () => noShow.mutate() },
    ]);
  }

  return (
    <Card className="p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 flex-row items-start gap-1.5">
          <Icon size={14} color={colors.brand} style={{ marginTop: 2 }} />
          <Text className="flex-1 font-body-medium text-sm">{order.items.map(orderItemLine).join(', ')}</Text>
        </View>
        <View className={cn('rounded-full px-2.5 py-1', status.box)}>
          <Text className={cn('font-body-semibold text-[11px]', status.text)}>{statusLabel(order.status)}</Text>
        </View>
      </View>
      <MutedText className="mt-1 text-xs">
        {channelText(order, 'seller')} · ₹{order.totalAmount} · {order.paymentMethod === 'COD' ? 'Cash' : 'Paid online'}
      </MutedText>
      <View className="mt-0.5 flex-row items-center gap-1">
        {showShop ? (
          <>
            <Store size={11} color={colors['ink-muted']} />
            <MutedText className="shrink text-[11px]" numberOfLines={1}>
              {order.shop.shopName || order.shop.title} ·
            </MutedText>
          </>
        ) : null}
        <MutedText className="text-[11px]">{orderDateTime(order.createdAt)}</MutedText>
      </View>

      {order.items.map((it) => (
        <BookingSummary key={it.id} details={it.bookingDetails} className="mt-2" />
      ))}
      {order.note ? (
        <View className="mt-2 flex-row items-start gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1.5">
          <NotebookPen size={12} color={colors.brand} style={{ marginTop: 2 }} />
          <Text className="flex-1 text-xs text-brand">
            <Text className="font-body-semibold text-xs text-brand">{"Buyer's note: "}</Text>
            {order.note}
          </Text>
        </View>
      ) : null}
      {order.deliveryStatus ? <DeliveryCard order={order} viewer="seller" /> : null}

      {order.status === 'PENDING' && order.paymentMethod === 'COD' ? (
        <View className="mt-3 flex-row items-center gap-2">
          <Pressable
            disabled={!eligible || noShow.isPending}
            onPress={confirmNoShow}
            accessibilityRole="button"
            className={cn('flex-row items-center gap-1.5 rounded-full border border-accent/40 px-3.5 py-1.5', (!eligible || noShow.isPending) && 'opacity-40')}
          >
            <AlertOctagon size={13} color={colors.accent} />
            <Text className="font-body-semibold text-xs text-accent">Buyer no-show</Text>
          </Pressable>
          {!eligible ? (
            <MutedText className="flex-1 text-[11px]">
              {order.channel === 'BOOKING' ? 'Available after the booking date' : 'Available after the promised time'}
            </MutedText>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

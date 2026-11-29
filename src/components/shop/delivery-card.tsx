import * as Linking from 'expo-linking';
import { Bike, CheckCircle2, Circle, IdCard, Phone, UserRound } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { OrderDelivery } from '@/lib/api/types';
import { BUYER_DELIVERY_STATUS, SELLER_DELIVERY_STATUS, vehicleLabel, type DeliveryStatus } from '@/lib/domain/delivery';
import { useTheme } from '@/lib/theme/theme-provider';
import { MutedText, Text } from '../ui/text';

function time(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return d.toLocaleString('en-IN', sameDay ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** A delivery order's progress and the partner carrying it (website: delivery-partner-card.tsx). */
export function DeliveryCard({ order, viewer }: { order: OrderDelivery; viewer: 'buyer' | 'seller' }) {
  const { colors } = useTheme();
  const status = order.deliveryStatus as DeliveryStatus;
  const p = order.deliveryPartner;
  const steps = [
    { label: 'Accepted', at: order.deliveryAcceptedAt },
    { label: 'Picked up', at: order.pickedUpAt },
    { label: 'Delivered', at: order.deliveredAt },
  ];

  return (
    <View className="mt-3 rounded-xl border border-brand/25 bg-brand-soft/40 p-3">
      <View className="flex-row items-center gap-1.5">
        <Bike size={14} color={colors.brand} />
        <Text className="flex-1 font-body-semibold text-xs text-brand">{(viewer === 'seller' ? SELLER_DELIVERY_STATUS : BUYER_DELIVERY_STATUS)[status]}</Text>
      </View>

      {status !== 'SEARCHING' ? (
        <View className="mt-2.5 flex-row gap-1.5">
          {steps.map((s) => (
            <View key={s.label} className="flex-1">
              <View className="flex-row items-center gap-1">
                {s.at ? <CheckCircle2 size={12} color={colors.brand} /> : <Circle size={12} color={colors['ink-muted']} />}
                <Text className={`font-body-semibold text-[11px] ${s.at ? '' : 'text-ink-muted'}`} numberOfLines={1}>
                  {s.label}
                </Text>
              </View>
              <MutedText className="pl-4 text-[10px]" numberOfLines={1}>
                {time(s.at) ?? '—'}
              </MutedText>
            </View>
          ))}
        </View>
      ) : null}

      {p ? (
        <View className="mt-3 flex-row items-center gap-3 rounded-lg border border-border bg-surface p-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-brand">
            <Text className="font-body-bold text-sm text-brand-ink">{p.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <View className="flex-row items-center gap-1.5">
              <UserRound size={13} color={colors['ink-muted']} />
              <Text className="font-body-semibold text-sm" numberOfLines={1}>
                {p.name}
              </Text>
            </View>
            {p.phone ? (
              <View className="flex-row items-center gap-1.5">
                <Phone size={12} color={colors['ink-muted']} />
                <Text className="text-xs">+91 {p.phone}</Text>
              </View>
            ) : null}
            {p.vehicleType || p.vehicleNumber ? (
              <View className="flex-row items-center gap-1.5">
                <Bike size={12} color={colors['ink-muted']} />
                <Text className="text-xs">{p.vehicleType ? vehicleLabel(p.vehicleType) : 'Vehicle'}</Text>
                {p.vehicleNumber ? (
                  <View className="rounded border border-border bg-bg px-1.5">
                    <Text className="font-body-semibold text-[11px] tracking-wide">{p.vehicleNumber}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
            {p.licenseNumber ? (
              <View className="flex-row items-center gap-1.5">
                <IdCard size={12} color={colors['ink-muted']} />
                <MutedText className="text-xs">DL {p.licenseNumber}</MutedText>
              </View>
            ) : null}
          </View>
          {p.phone && status !== 'DELIVERED' ? (
            <Pressable
              onPress={() => Linking.openURL(`tel:+91${p.phone}`)}
              accessibilityRole="button"
              className="flex-row items-center gap-1 rounded-full bg-brand px-3 py-1.5"
            >
              <Phone size={12} color={colors['brand-ink']} />
              <Text className="font-body-semibold text-xs text-brand-ink">Call</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

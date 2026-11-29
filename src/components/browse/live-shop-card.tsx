import { router } from 'expo-router';
import { Clock, MapPin, Package, Store, Wrench } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { LiveShop, Rating } from '@/lib/api/types';
import { conditionLabel } from '@/lib/domain/item-condition';
import { FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import { shopName, shortCloudeName, shortPrice, timeAgo } from '@/lib/format';
import { useTheme } from '@/lib/theme/theme-provider';
import { Card } from '../ui/card';
import { MutedText, Text } from '../ui/text';
import { Meta, RatingBadge } from './parts';
import { Photo } from './photo';

/** "Fresh listings near you" shop card (website: live-shop-card.tsx) — with its newest items. */
export function LiveShopCard({ shop, rating }: { shop: LiveShop; rating?: Rating }) {
  const { colors } = useTheme();
  const name = shopName(shop);
  const cover = shop.coverImageUrl || shop.products.find((p) => p.imageUrl)?.imageUrl || FALLBACK_LISTING_IMAGE;
  const more = shop._count.products - shop.products.length;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/listing/[id]', params: { id: shop.id } })}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => pressed && { opacity: 0.92 }}
    >
      <Card className="overflow-hidden">
        <View className="aspect-[16/9]">
          <Photo uri={cover} shade="bottom" label={name} />
          <View className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1">
            <Text className="font-body-semibold text-[11px] text-white">{shortCloudeName(shop.cloude.name)}</Text>
          </View>
          <View className="absolute right-3 top-3 flex-row items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5">
            <View className="h-1.5 w-1.5 rounded-full bg-white" />
            <Text className="font-body-bold text-[10px] uppercase tracking-wide text-white">Live</Text>
          </View>
        </View>

        <View className="p-3.5">
          <View className="flex-row items-start justify-between gap-2">
            <Text className="flex-1 font-display text-base" numberOfLines={1}>
              {name}
            </Text>
            <RatingBadge rating={rating} />
          </View>
          <Meta icon={Store} text={shop.category.name} className="mt-0.5" />

          {shop.products.length > 0 ? (
            <View className="mt-3 gap-2 border-t border-border pt-3">
              {shop.products.map((p) => {
                const condition = conditionLabel(p.condition);
                return (
                  <View key={p.id} className="flex-row items-center gap-2.5">
                    <View className="h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-brand-soft">
                      {p.imageUrl ? (
                        <Photo uri={p.imageUrl} width={96} />
                      ) : p.isService ? (
                        <Wrench size={14} color={colors.brand} />
                      ) : (
                        <Package size={14} color={colors.brand} />
                      )}
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="font-body-medium text-xs" numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text className="font-body-semibold text-[11px] text-brand" numberOfLines={1}>
                        {shortPrice(p)}
                        {condition ? <Text className="font-body-medium text-[11px] text-ink-muted"> · {condition}</Text> : null}
                      </Text>
                    </View>
                  </View>
                );
              })}
              {more > 0 ? (
                <MutedText className="font-body-medium text-[11px]">
                  +{more} more {more === 1 ? 'item' : 'items'}
                </MutedText>
              ) : null}
            </View>
          ) : (
            <MutedText className="mt-3 border-t border-border pt-3 text-xs" numberOfLines={2}>
              {shop.description || 'Products coming soon'}
            </MutedText>
          )}

          <View className="mt-3 flex-row items-center justify-between gap-3">
            {shop.city ? <Meta icon={MapPin} text={shop.city} /> : <View />}
            <Meta icon={Clock} text={timeAgo(shop.createdAt)} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

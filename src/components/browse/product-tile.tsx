import { Package, Wrench } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import type { Product } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import type { ProductView } from '@/lib/domain/product-view';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from '../ui/text';
import { Photo } from './photo';

export const BADGE_CLASS = {
  brand: 'bg-brand',
  accent: 'bg-accent',
  muted: 'bg-black/55',
} as const;

/** One product / service in a shop's catalogue grid; tapping opens its full sheet. */
export const ProductTile = memo(function ProductTile({
  product: p,
  view,
  onPress,
}: {
  product: Product;
  view: ProductView;
  onPress: (p: Product) => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => onPress(p)}
      accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${view.priceText}`}
      className="flex-1 overflow-hidden rounded-xl border border-border bg-surface"
      style={({ pressed }) => pressed && { opacity: 0.9 }}
    >
      <View className="aspect-square items-center justify-center bg-brand-soft">
        {p.imageUrl ? (
          <Photo uri={p.imageUrl} width={360} label={p.name} />
        ) : p.isService ? (
          <Wrench size={26} color={colors.brand} />
        ) : (
          <Package size={26} color={colors.brand} />
        )}
        {view.badge ? (
          <View className={cn('absolute left-1.5 top-1.5 max-w-[85%] rounded-full px-2 py-0.5', BADGE_CLASS[view.badgeTone ?? 'muted'])}>
            <Text className="font-body-semibold text-[10px] text-white" numberOfLines={1}>
              {view.badge}
            </Text>
          </View>
        ) : null}
      </View>
      <View className="p-2.5">
        <Text className="font-body-medium text-[13px]" numberOfLines={2}>
          {p.name}
        </Text>
        <Text className="mt-0.5 font-body-bold text-[12px] text-brand" numberOfLines={1}>
          {view.priceText}
        </Text>
        {view.priceText2 ? (
          <Text className="font-body-semibold text-[11px] text-brand" numberOfLines={1}>
            {view.priceText2}
          </Text>
        ) : null}
        {view.highlights.length > 0 ? (
          <Text className="mt-1 text-[10px] text-ink-muted" numberOfLines={2}>
            {view.highlights.slice(0, 3).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

import { Check, ExternalLink, Package, ShoppingCart, Wrench, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Product } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import type { ProductView } from '@/lib/domain/product-view';
import { listingUrl, openWebsite } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';
import { Button } from '../ui/button';
import { MutedText, Text } from '../ui/text';
import { Photo } from './photo';
import { BADGE_CLASS } from './product-tile';

export type BuyState = {
  /** Hidden for the shop's own seller. */
  show: boolean;
  /** Financing schemes are applied for on the website (Phase 4 in the app). */
  websiteOnly?: boolean;
  busy?: boolean;
  added?: boolean;
  onBuy: () => void;
  onViewCart: () => void;
};

/**
 * Everything about one product / service / property / doctor / course / scheme — the
 * website's details modals in one bottom sheet, with its Buy / Book / Rent button.
 */
export function ProductSheet({
  product,
  view,
  listingId,
  buy,
  onClose,
}: {
  product: Product | null;
  view: ProductView | null;
  listingId: string;
  buy?: BuyState;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const p = product;

  return (
    <Modal visible={!!p} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <Pressable className="flex-1 bg-black/50" onPress={onClose} accessibilityLabel="Close" />
      {p && view ? (
        <View className="max-h-[88%] overflow-hidden rounded-t-3xl bg-surface">
          <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
            <View className="h-60 items-center justify-center bg-brand-soft">
              {p.imageUrl ? (
                <Photo uri={p.imageUrl} width={900} label={p.name} />
              ) : p.isService ? (
                <Wrench size={40} color={colors.brand} />
              ) : (
                <Package size={40} color={colors.brand} />
              )}
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-black/50"
              >
                <X size={18} color="#fff" />
              </Pressable>
              {view.badge ? (
                <View className={cn('absolute bottom-3 left-3 rounded-full px-2.5 py-1', BADGE_CLASS[view.badgeTone ?? 'muted'])}>
                  <Text className="font-body-semibold text-[11px] text-white">{view.badge}</Text>
                </View>
              ) : null}
            </View>

            <View className="px-5 pt-4">
              <Text className="font-display text-xl leading-tight">{p.name}</Text>
              <Text className="mt-1 font-display-extrabold text-lg text-brand">{view.priceText}</Text>
              {view.priceText2 ? <Text className="font-body-semibold text-[15px] text-brand">{view.priceText2}</Text> : null}

              {view.highlights.length > 0 ? (
                <View className="mt-3 flex-row flex-wrap gap-1.5">
                  {view.highlights.map((h) => (
                    <View key={h} className="rounded-full border border-border bg-bg px-2.5 py-1">
                      <Text className="text-[11px] text-ink-muted">{h}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {p.description ? (
                <View className="mt-4">
                  <Text className="mb-1 font-body-semibold text-[11px] uppercase tracking-wider text-ink-muted">About</Text>
                  <Text className="text-sm leading-relaxed">{p.description}</Text>
                </View>
              ) : null}

              {view.rows.length > 0 ? (
                <View className="mt-4 overflow-hidden rounded-xl border border-border">
                  {view.rows.map((row, i) => (
                    <View key={`${row.label}-${i}`} className={cn('flex-row gap-3 px-3.5 py-2.5', i % 2 === 1 && 'bg-surface-hover/60')}>
                      <MutedText className="w-[40%] text-[13px]">{row.label}</MutedText>
                      <Text className="flex-1 font-body-medium text-[13px]">{row.value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {buy?.show ? (
                <View className="mt-5 gap-2.5">
                  {buy.websiteOnly ? (
                    <>
                      <Button
                        title={`${view.actionLabel} on dukancloude.com`}
                        icon={<ExternalLink size={17} color={colors['brand-ink']} />}
                        onPress={() => openWebsite(listingUrl(listingId))}
                      />
                      <MutedText className="text-center text-xs">Applying with your documents arrives in a later app update.</MutedText>
                    </>
                  ) : buy.added ? (
                    <>
                      <Button title="Added to your bucket list" disabled icon={<Check size={18} color={colors['brand-ink']} />} />
                      <Button title="View bucket list" variant="outline" icon={<ShoppingCart size={17} color={colors.ink} />} onPress={buy.onViewCart} />
                    </>
                  ) : (
                    <Button title={view.actionLabel} loading={buy.busy} icon={<ShoppingCart size={18} color={colors['brand-ink']} />} onPress={buy.onBuy} />
                  )}
                </View>
              ) : null}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </Modal>
  );
}

import { router } from 'expo-router';
import { Check, ChevronRight, Heart, MapPin, Sparkles, Star } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import type { ListingSummary } from '@/lib/api/types';
import { categoryTone, FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import { isNew, shopName } from '@/lib/format';
import { formatDistance } from '@/lib/location/store';
import { useTheme } from '@/lib/theme/theme-provider';
import { useSavedShop } from '@/lib/wishlist';
import { Card } from '../ui/card';
import { MutedText, Text } from '../ui/text';
import { Photo } from './photo';

/**
 * A shop in a two-column grid (website: shop-card.tsx, phone layout): cover with the
 * category tag, initial avatar, name, stars, description, city · distance, Visit Store.
 */
export const ShopCard = memo(function ShopCard({
  listing,
  distanceKm,
  cloudeSlug,
}: {
  listing: ListingSummary;
  distanceKm?: number;
  /** The Cloude being browsed — the tag and avatar take that category's colour. */
  cloudeSlug?: string;
}) {
  const { colors, scheme } = useTheme();
  const name = shopName(listing);
  const categoryName = listing.category?.name ?? listing.cloude?.name ?? '';
  const tone = categoryTone(cloudeSlug ?? listing.cloude?.slug, listing.category?.slug ?? categoryName);
  const toneColor = scheme === 'dark' ? tone.dark : tone.light;
  const rated = !!listing.rating?.count && listing.rating.avg != null;
  const verified = !!(listing.seller?.isEmailVerified || listing.seller?.isPhoneVerified);
  const { saved, toggle, canShow } = useSavedShop(listing.id);
  const open = () => router.push({ pathname: '/listing/[id]', params: { id: listing.id } });

  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={name} className="flex-1">
      {/* `grow`, not `flex-1`: on phones a zero flex-basis collapses the card to nothing. */}
      <Card className="grow overflow-hidden">
        <View className="aspect-[16/10]">
          <Photo uri={listing.coverImageUrl || FALLBACK_LISTING_IMAGE} width={400} shade="bottom" label={name} />
          <View className="absolute left-2 top-2 max-w-[70%] rounded-md px-1.5 py-0.5" style={{ backgroundColor: toneColor }}>
            <Text className="font-body-bold text-[9px] uppercase tracking-wider text-white" numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
          {canShow ? (
            <Pressable
              onPress={toggle}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove from saved shops' : 'Save shop'}
              className="absolute right-1.5 top-1.5 h-7 w-7 items-center justify-center rounded-full bg-black/40"
            >
              <Heart size={14} color={saved ? '#F43F5E' : '#fff'} fill={saved ? '#F43F5E' : 'transparent'} />
            </Pressable>
          ) : null}
          {isNew(listing.createdAt) ? (
            <View className="absolute bottom-1.5 right-1.5 flex-row items-center gap-1 rounded-full bg-white/90 px-2 py-0.5">
              <Sparkles size={10} color={colors.brand} />
              <Text className="font-body-semibold text-[10px] text-[#181C22]">New</Text>
            </View>
          ) : null}
        </View>

        <View className="grow px-2.5 pb-2.5">
          <View
            className="-mt-5 mb-1.5 h-10 w-10 items-center justify-center rounded-full border-[3px] border-surface"
            style={{ backgroundColor: toneColor }}
          >
            <Text className="font-body-bold text-sm text-white">{name.trim().charAt(0).toUpperCase() || 'S'}</Text>
            {verified ? (
              <View className="absolute -bottom-1 -right-1.5 h-4 w-4 items-center justify-center rounded-full border-2 border-surface bg-brand">
                <Check size={9} color={colors['brand-ink']} strokeWidth={3.5} />
              </View>
            ) : null}
          </View>

          <Text className="font-display text-sm leading-tight" numberOfLines={1}>
            {name}
          </Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Star size={11} color="#FBBF24" fill={rated ? '#FBBF24' : 'transparent'} />
            <Text className="font-body-semibold text-[11px]">{rated ? listing.rating!.avg!.toFixed(1) : 'New'}</Text>
            <MutedText className="shrink text-[11px]" numberOfLines={1}>
              · {categoryName}
            </MutedText>
          </View>
          {listing.description ? (
            <MutedText className="mt-1.5 text-[11px] leading-snug" numberOfLines={2}>
              {listing.description}
            </MutedText>
          ) : null}
          {listing.city || distanceKm != null ? (
            <View className="mt-1.5 flex-row items-center gap-1">
              <MapPin size={12} color={colors.brand} />
              <Text className="shrink font-body-medium text-[11px] text-brand" numberOfLines={1}>
                {listing.city}
                {distanceKm != null ? `${listing.city ? ' • ' : ''}${formatDistance(distanceKm)}` : ''}
              </Text>
            </View>
          ) : null}

          <View className="mt-auto pt-3">
            <View className="flex-row items-center justify-center rounded-xl bg-brand px-3 py-2">
              <Text className="font-body-bold text-[13px] text-brand-ink">Visit Store</Text>
              <ChevronRight size={15} color={colors['brand-ink']} />
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
});

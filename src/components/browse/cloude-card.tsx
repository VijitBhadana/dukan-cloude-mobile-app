import { router } from 'expo-router';
import { ArrowUpRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { CLOUDE_CARD_STYLES, FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import type { Cloude } from '@/lib/domain/catalogue';
import { shortCloudeName } from '@/lib/format';
import { useTheme } from '@/lib/theme/theme-provider';
import { Card } from '../ui/card';
import { MutedText, Text } from '../ui/text';
import { NamedIcon } from './icon';
import { Photo } from './photo';

/** Home-page Cloude card (website: cloude-card.tsx) — photo, category count, title, blurb, tags. */
export function CloudeCard({ cloude }: { cloude: Cloude }) {
  const { colors } = useTheme();
  const style = CLOUDE_CARD_STYLES[cloude.slug];
  const title = style?.title ?? shortCloudeName(cloude.name);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/cloudes/[slug]', params: { slug: cloude.slug } })}
      accessibilityRole="button"
      accessibilityLabel={`${title} — ${cloude.categories.length} categories`}
      className="flex-1"
      style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}
    >
      {/* `grow`, not `flex-1`: on phones a zero flex-basis collapses the card to nothing. */}
      <Card className="grow rounded-[22px] p-2">
        <View className="aspect-[4/3] overflow-hidden rounded-[16px]">
          <Photo uri={style?.image ?? FALLBACK_LISTING_IMAGE} width={500} label={title} />
          <View className="absolute left-2 top-2 flex-row items-center gap-1 rounded-full bg-black/60 px-2 py-1">
            <NamedIcon name={style?.icon ?? cloude.icon} size={11} color="#FBBF24" />
            <Text className="font-body-semibold text-[10px] text-white">{cloude.categories.length} categories</Text>
          </View>
          <View className="absolute bottom-1.5 right-1.5 h-8 w-8 items-center justify-center rounded-full bg-brand">
            <ArrowUpRight size={16} color={colors['brand-ink']} />
          </View>
        </View>
        <View className="grow px-1 pb-1 pt-2.5">
          <Text className="font-display text-[15px] leading-tight" numberOfLines={1}>
            {title}
          </Text>
          <MutedText className="mt-1 text-[11px] leading-snug" numberOfLines={2}>
            {style?.blurb ?? cloude.description}
          </MutedText>
          {style?.tags ? (
            <View className="mt-auto flex-row flex-wrap gap-1 pt-2">
              {style.tags.map((tag) => (
                <View key={tag} className="rounded-md bg-surface-hover px-1.5 py-0.5">
                  <Text className="font-body-bold text-[9px] uppercase tracking-wide">{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );
}

import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Heart, MapPin, Search, ShieldCheck, Store, Zap } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdPopup } from '@/components/browse/ad-popup';
import { CloudeCard } from '@/components/browse/cloude-card';
import { JobCard } from '@/components/browse/job-card';
import { LiveShopCard } from '@/components/browse/live-shop-card';
import { LocationChip, LocationSheet } from '@/components/browse/location-sheet';
import { EmptyState, IconButton, SectionHeader, Skeleton } from '@/components/browse/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';
import { MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import { useAuth } from '@/lib/auth/store';
import { useCatalogue } from '@/lib/domain/catalogue';
import { nearParams, useUserLocation } from '@/lib/location/store';
import { useTheme } from '@/lib/theme/theme-provider';

// Cloude cards shown before "View all".
const CLOUDE_PREVIEW = 6;

/** Buyer home (website: app/page.tsx) — location, search, Cloudes, fresh listings near you. */
export default function BuyerHome() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const location = useUserLocation((s) => s.location);
  const catalogue = useCatalogue();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [allCloudes, setAllCloudes] = useState(false);
  const categoryCount = useMemo(() => catalogue.reduce((n, c) => n + c.categories.length, 0), [catalogue]);

  const fresh = useQuery({
    queryKey: ['listings', 'fresh', location],
    queryFn: () => api.listings.fresh(nearParams(location), 8),
  });

  const shownCloudes = allCloudes ? catalogue : catalogue.slice(0, CLOUDE_PREVIEW);
  const cloudeRows: (typeof catalogue)[] = [];
  for (let i = 0; i < shownCloudes.length; i += 2) cloudeRows.push(shownCloudes.slice(i, i + 2));

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView
        contentContainerClassName="pb-10"
        refreshControl={
          <RefreshControl refreshing={fresh.isRefetching} onRefresh={() => void fresh.refetch()} tintColor={colors.brand} colors={[colors.brand]} />
        }
      >
        {/* Header: logo, location, saved shops */}
        <View className="flex-row items-center justify-between gap-3 px-4 pt-3">
          <Logo size={30} />
          {user?.role === 'BUYER' || !user ? (
            <IconButton icon={Heart} label="Saved shops" onPress={() => router.push('/wishlist')} />
          ) : null}
        </View>

        <View className="mt-4 flex-row items-center gap-3 px-4">
          <View className="min-w-0 flex-1">
            <LocationChip onPress={() => setPickerOpen(true)} />
          </View>
        </View>

        <Pressable
          onPress={() => router.navigate({ pathname: '/(buyer)/search', params: { focus: '1' } })}
          accessibilityRole="search"
          accessibilityLabel="Search shops, products and services"
          className="mx-4 mt-3 h-12 flex-row items-center gap-2.5 rounded-2xl border border-border bg-surface px-4"
        >
          <Search size={18} color={colors['ink-muted']} />
          <MutedText className="flex-1 text-[14px]" numberOfLines={1}>
            Search shops, products, services…
          </MutedText>
        </Pressable>

        {/* Hero strip — the website's headline and trust points, phone-sized */}
        <View className="mx-4 mt-4 overflow-hidden rounded-2xl bg-brand-soft p-4">
          <Text className="font-display-extrabold text-[22px] leading-tight">
            Buy, sell, hire & book every business, <Text className="font-display-extrabold text-[22px] text-brand">near you.</Text>
          </Text>
          <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
            {[
              { icon: ShieldCheck, text: 'OTP-verified sellers' },
              { icon: MapPin, text: 'Location-based' },
              { icon: Zap, text: 'Free to post' },
            ].map(({ icon: Icon, text }) => (
              <View key={text} className="flex-row items-center gap-1.5">
                <Icon size={14} color={colors.brand} />
                <Text className="font-body-medium text-xs">{text}</Text>
              </View>
            ))}
          </View>
          <View className="mt-4 flex-row border-t border-brand/20 pt-3">
            {[
              { value: String(catalogue.length), label: 'Cloudes' },
              { value: `${categoryCount}+`, label: 'Categories' },
              { value: 'Free', label: 'To post an ad' },
            ].map((s) => (
              <View key={s.label} className="flex-1 items-center">
                <Text className="font-display-extrabold text-xl">{s.value}</Text>
                <MutedText className="text-[11px]">{s.label}</MutedText>
              </View>
            ))}
          </View>
        </View>

        {/* Cloudes */}
        <View className="mt-7 px-4">
          <SectionHeader
            title={`Explore ${catalogue.length} Cloudes`}
            subtitle="Every local trade and business with its own space."
            action={allCloudes ? 'Show less' : 'View all'}
            onAction={() => setAllCloudes((v) => !v)}
          />
          <View className="gap-3">
            {cloudeRows.map((row) => (
              <View key={row[0].slug} className="flex-row gap-3">
                {row.map((c) => (
                  <CloudeCard key={c.slug} cloude={c} />
                ))}
                {row.length === 1 ? <View className="flex-1" /> : null}
              </View>
            ))}
          </View>
        </View>

        {/* Fresh listings near you */}
        <View className="mt-8 px-4">
          <SectionHeader
            title="Fresh listings near you"
            subtitle={
              location
                ? `Top-rated shops, services & jobs in and around ${location.city}.`
                : 'Top-rated shops, services & jobs — set your location to see ones near you.'
            }
          />
          {fresh.isPending ? (
            <View className="gap-4">
              {[0, 1].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-[16/9] rounded-none" />
                  <View className="gap-2 p-3.5">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </View>
                </Card>
              ))}
            </View>
          ) : fresh.isError ? (
            <EmptyState
              title="Couldn't load listings"
              text="The server may be waking up — this can take a few seconds."
              action={<Button title="Try again" variant="outline" className="w-40" onPress={() => fresh.refetch()} />}
            />
          ) : fresh.data.length === 0 ? (
            <EmptyState
              icon={Store}
              title={location ? `Nothing live near ${location.city} yet` : 'No live shops yet'}
              text={
                location
                  ? 'Be the first shop, service or job in your area — or pick another location.'
                  : 'Be the first to open a shop — it shows up here as soon as it goes live.'
              }
              action={
                location ? (
                  <Button title="Change location" variant="outline" className="w-48" onPress={() => setPickerOpen(true)} />
                ) : undefined
              }
            />
          ) : (
            <View className="gap-4">
              {fresh.data.map((item) =>
                item.kind === 'shop' ? (
                  <LiveShopCard key={`shop-${item.id}`} shop={item} rating={item.rating} />
                ) : (
                  <JobCard key={`job-${item.id}`} job={item} rating={item.rating} />
                ),
              )}
            </View>
          )}
        </View>

        {/* Sell CTA */}
        {user?.role !== 'SELLER' ? (
          <View className="mx-4 mt-8 items-center rounded-2xl border border-border bg-surface p-5">
            <Text className="text-center font-display text-lg">Have something to sell or a service to offer?</Text>
            <MutedText className="mt-1.5 text-center">
              Open your shop in under 2 minutes — pick a Cloude, add details and go live.
            </MutedText>
            <Button
              className="mt-4"
              title="Start selling — it's free"
              onPress={() =>
                user
                  ? Alert.alert(
                      'Seller account needed',
                      'Shops are run from a seller account. Log out from Account, then create a seller account with another email.',
                    )
                  : router.push({ pathname: '/(auth)/register', params: { role: 'SELLER' } })
              }
            />
          </View>
        ) : null}
      </ScrollView>

      <LocationSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
      <AdPopup />
    </SafeAreaView>
  );
}

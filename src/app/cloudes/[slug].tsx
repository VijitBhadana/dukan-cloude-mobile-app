import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Briefcase, LayoutGrid, MapPin, Search, Share2, SlidersHorizontal, Store, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, TextInput, View } from 'react-native';
import { NamedIcon } from '@/components/browse/icon';
import { JobCard } from '@/components/browse/job-card';
import { LocationSheet } from '@/components/browse/location-sheet';
import { Chip, EmptyState, IconButton, Skeleton, TopBar } from '@/components/browse/parts';
import { ShopCard } from '@/components/browse/shop-card';
import { Button } from '@/components/ui/button';
import { MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import type { ListingSummary } from '@/lib/api/types';
import { categoryIcon, useCloude } from '@/lib/domain/catalogue';
import { categoryTone } from '@/lib/domain/cloude-styles';
import type { Job } from '@/lib/domain/jobs';
import { shortCloudeName, shopName } from '@/lib/format';
import { distanceKm, nearParams, useUserLocation } from '@/lib/location/store';
import { cloudeUrl, shareLink } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';

const PAGE_SIZE = 24;
// Category chips shown before "View all".
const PREVIEW_COUNT = 8;

/**
 * A Cloude (website: app/cloudes/[slug]/page.tsx, phone layout): search, category chips and
 * the shops in the buyer's area — or job cards in Jobs & Freelancing. `?category=` selects one.
 */
export default function CloudeScreen() {
  const { slug, category: categoryParam } = useLocalSearchParams<{ slug: string; category?: string }>();
  const { colors, scheme } = useTheme();
  const cloude = useCloude(slug);
  const location = useUserLocation((s) => s.location);
  const near = nearParams(location);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeCategory = categoryParam ? cloude?.categories.find((c) => c.slug === categoryParam) : undefined;
  const isJobBoard = !!cloude?.jobBoard;
  const alsoJobs = !isJobBoard && !!cloude?.jobPosts;
  const q = query.trim().toLowerCase();

  const shops = useInfiniteQuery({
    queryKey: ['listings', 'cloude', slug, activeCategory?.slug ?? null, location],
    queryFn: ({ pageParam }) =>
      api.listings.list({ cloudeSlug: slug, categorySlug: activeCategory?.slug, page: pageParam, pageSize: PAGE_SIZE, ...near }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: !!cloude && !isJobBoard,
  });

  const jobs = useQuery({
    queryKey: ['jobs', 'cloude', slug, activeCategory?.slug ?? null, location],
    queryFn: () => api.jobs.list({ cloudeSlug: slug, categorySlug: activeCategory?.slug, pageSize: 48, ...near }),
    enabled: !!cloude && (isJobBoard || alsoJobs),
  });

  // Category chips with their group icon and colour; the search box narrows them too.
  const chips = useMemo(
    () =>
      (cloude?.categories ?? []).map((c) => {
        const tone = categoryTone(cloude?.slug, c.slug);
        return { ...c, icon: categoryIcon(cloude, c.slug), color: scheme === 'dark' ? tone.dark : tone.light };
      }),
    [cloude, scheme],
  );
  const shownChips = q ? chips.filter((c) => c.name.toLowerCase().includes(q)) : chips;
  const canExpand = !q && chips.length > PREVIEW_COUNT;
  const visibleChips = canExpand && !expanded ? shownChips.filter((c, i) => i < PREVIEW_COUNT || c.slug === activeCategory?.slug) : shownChips;

  const allShops = useMemo(() => shops.data?.pages.flatMap((p) => p.items) ?? [], [shops.data]);
  const shownShops = useMemo(
    () =>
      q
        ? allShops.filter((l) =>
            [shopName(l), l.category?.name, l.description, l.city].some((f) => f?.toLowerCase().includes(q)),
          )
        : allShops,
    [allShops, q],
  );
  const allJobs = jobs.data?.items ?? [];
  const shownJobs = q
    ? allJobs.filter((j) => [j.title, j.companyName, j.location, j.category.name].some((f) => f?.toLowerCase().includes(q)))
    : allJobs;

  if (!cloude) {
    return (
      <View className="flex-1">
        <TopBar title="Cloude" />
        <View className="p-4">
          <EmptyState title="This Cloude isn't available" text="It may have been removed. Go back and pick another one." />
        </View>
      </View>
    );
  }

  const shortName = shortCloudeName(cloude.name);
  const selectCategory = (categorySlug?: string) => router.setParams({ category: categorySlug ?? '' });
  const loading = isJobBoard ? jobs.isPending : shops.isPending;
  const failed = isJobBoard ? jobs.isError : shops.isError;
  const refetch = () => (isJobBoard ? jobs.refetch() : Promise.all([shops.refetch(), alsoJobs ? jobs.refetch() : null]));

  const header = (
    <View className="pb-3">
      {/* Cloude / category header */}
      <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-3.5">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-brand-soft">
          <NamedIcon name={cloude.icon} size={22} color={colors.brand} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-display text-lg leading-tight" numberOfLines={2}>
            {activeCategory ? activeCategory.name : cloude.name}
          </Text>
          <MutedText className="mt-0.5 text-xs" numberOfLines={2}>
            {activeCategory ? `${isJobBoard ? 'Jobs' : 'Shops'} in ${activeCategory.name}` : cloude.description}
          </MutedText>
        </View>
      </View>

      <Pressable onPress={() => setPickerOpen(true)} className="mt-3 flex-row items-center gap-1.5" accessibilityRole="button">
        <MapPin size={14} color={colors.brand} />
        <MutedText className="shrink text-xs" numberOfLines={1}>
          {location ? `Showing ${isJobBoard ? 'jobs' : 'shops'} in and around ` : `Showing ${isJobBoard ? 'jobs' : 'shops'} in `}
          <Text className="font-body-semibold text-xs">{location ? location.city : 'all cities'}</Text>
        </MutedText>
        <Text className="font-body-semibold text-xs text-brand">· Change</Text>
      </Pressable>

      {/* Search inside this Cloude */}
      <View className="mt-3 h-12 flex-row items-center gap-2 rounded-2xl border border-border bg-surface pl-3.5 pr-1.5">
        <Search size={18} color={colors['ink-muted']} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={isJobBoard ? 'Search categories or jobs…' : 'Search categories, stores or services…'}
          placeholderTextColor={colors['ink-muted']}
          selectionColor={colors.brand}
          returnKeyType="search"
          className="h-full flex-1 font-body text-[14px] text-ink"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} className="h-8 w-8 items-center justify-center" accessibilityLabel="Clear search">
            <X size={16} color={colors['ink-muted']} />
          </Pressable>
        ) : null}
        {canExpand ? (
          <Pressable
            onPress={() => setExpanded((v) => !v)}
            accessibilityLabel={expanded ? 'Show fewer categories' : 'Show all categories'}
            className={`h-9 w-9 items-center justify-center rounded-xl ${expanded ? 'bg-brand-soft' : ''}`}
          >
            <SlidersHorizontal size={17} color={expanded ? colors.brand : colors['ink-muted']} />
          </Pressable>
        ) : null}
      </View>

      {/* Categories */}
      <View className="mt-4 rounded-2xl border border-border bg-surface p-3.5">
        <View className="mb-3 flex-row items-center gap-2">
          <Text className="font-body-bold text-[12px] uppercase tracking-[1.5px]">Categories</Text>
          <View className="rounded-full border border-brand/40 bg-brand-soft px-2 py-0.5">
            <Text className="font-body-semibold text-[10px] text-brand">{chips.length} available</Text>
          </View>
          {canExpand ? (
            <Pressable onPress={() => setExpanded((v) => !v)} className="ml-auto" hitSlop={8}>
              <Text className="font-body-semibold text-xs text-brand">{expanded ? 'Show less' : 'View all'}</Text>
            </Pressable>
          ) : null}
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label={isJobBoard ? 'All Jobs' : 'All Shops'}
            active={!activeCategory}
            icon={<LayoutGrid size={13} color={!activeCategory ? colors['brand-ink'] : colors.brand} />}
            onPress={() => selectCategory(undefined)}
          />
          {visibleChips.map((c) => {
            const active = activeCategory?.slug === c.slug;
            return (
              <Chip
                key={c.slug}
                label={c.name}
                active={active}
                icon={<NamedIcon name={c.icon} size={13} color={active ? colors['brand-ink'] : c.color} />}
                onPress={() => selectCategory(active ? undefined : c.slug)}
              />
            );
          })}
          {q && shownChips.length === 0 ? <MutedText className="text-xs">No category matches “{query.trim()}”.</MutedText> : null}
        </View>
      </View>

      {/* List heading */}
      {!loading && !failed ? (
        <View className="mt-5 flex-row items-end justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="font-display text-base">
              {isJobBoard ? 'Open jobs' : location ? 'Nearby Stores' : 'All Stores'}
            </Text>
            <MutedText className="text-xs" numberOfLines={1}>
              {activeCategory?.name ?? shortName} · {location ? `in & around ${location.city}` : 'all cities'}
            </MutedText>
          </View>
          <Text className="font-body-semibold text-xs text-brand">
            {isJobBoard
              ? `${shownJobs.length} ${shownJobs.length === 1 ? 'job' : 'jobs'}`
              : `${q ? shownShops.length : (shops.data?.pages[0]?.total ?? 0)} ${shownShops.length === 1 ? 'store' : 'stores'}`}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View className="flex-row gap-3">
      {[0, 1].map((i) => (
        <View key={i} className="flex-1 gap-2">
          <Skeleton className="aspect-[16/10] rounded-2xl" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </View>
      ))}
    </View>
  ) : failed ? (
    <EmptyState
      title="Couldn't load"
      text="The server may be waking up — this can take a few seconds."
      action={<Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />}
    />
  ) : q ? (
    <EmptyState title={`Nothing matches “${query.trim()}”`} action={<Button title="Clear search" variant="outline" className="w-44" onPress={() => setQuery('')} />} />
  ) : (
    <EmptyState
      icon={isJobBoard ? Briefcase : Store}
      title={`No ${isJobBoard ? 'jobs' : 'shops'} posted yet in ${activeCategory?.name ?? shortName}`}
      text={location ? `Nothing in and around ${location.city} yet — try "All cities" or another area.` : 'Be the first to post here.'}
      action={location ? <Button title="Change location" variant="outline" className="w-48" onPress={() => setPickerOpen(true)} /> : undefined}
    />
  );

  const shareButton = (
    <IconButton icon={Share2} label="Share" onPress={() => shareLink(activeCategory?.name ?? cloude.name, cloudeUrl(cloude.slug, activeCategory?.slug))} />
  );
  const refreshControl = (
    <RefreshControl refreshing={false} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />
  );

  return (
    <View className="flex-1">
      <TopBar title={shortName} subtitle={activeCategory?.name} right={shareButton} />
      {isJobBoard ? (
        <FlatList<Job>
          key="jobs"
          data={shownJobs}
          keyExtractor={(j) => j.id}
          renderItem={({ item }) => <JobCard job={item} />}
          ItemSeparatorComponent={() => <View className="h-3" />}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          contentContainerClassName="p-4 pb-10"
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        />
      ) : (
        <FlatList<ListingSummary>
          key="shops"
          data={shownShops}
          numColumns={2}
          keyExtractor={(l) => l.id}
          columnWrapperClassName="gap-3"
          renderItem={({ item, index }) => (
            <>
              <ShopCard listing={item} cloudeSlug={cloude.slug} distanceKm={distanceKm(location, item.latitude, item.longitude)} />
              {/* Keeps a lone last card half-width. */}
              {index === shownShops.length - 1 && shownShops.length % 2 === 1 ? <View className="flex-1" /> : null}
            </>
          )}
          ItemSeparatorComponent={() => <View className="h-3" />}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={
            <View>
              {shops.isFetchingNextPage ? <ActivityIndicator className="mt-4" color={colors.brand} /> : null}
              {alsoJobs && shownJobs.length > 0 ? (
                <View className="mt-8 gap-3 border-t border-border pt-6">
                  <View>
                    <Text className="font-display text-lg">Jobs in {activeCategory?.name ?? shortName}</Text>
                    <MutedText className="mt-0.5 text-xs">
                      Vacancies posted by agencies, banks and CA firms here.
                    </MutedText>
                  </View>
                  {shownJobs.map((j) => (
                    <JobCard key={j.id} job={j} />
                  ))}
                </View>
              ) : null}
            </View>
          }
          onEndReached={() => {
            if (shops.hasNextPage && !shops.isFetchingNextPage && !q) void shops.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          contentContainerClassName="p-4 pb-10"
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        />
      )}
      <LocationSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </View>
  );
}

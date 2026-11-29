import { useInfiniteQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Clock, List, Map as MapIcon, Search, SlidersHorizontal, Store, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NamedIcon } from '@/components/browse/icon';
import { LocationChip, LocationSheet } from '@/components/browse/location-sheet';
import { OsmMap, type MapMarker } from '@/components/browse/osm-map';
import { Chip, EmptyState, Skeleton } from '@/components/browse/parts';
import { ShopCard } from '@/components/browse/shop-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import type { ListingSummary } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { useCatalogue } from '@/lib/domain/catalogue';
import { shopName, shortCloudeName } from '@/lib/format';
import { distanceKm, nearParams, useUserLocation } from '@/lib/location/store';
import { useRecentSearches } from '@/lib/recent-searches';
import { useTheme } from '@/lib/theme/theme-provider';

type Sort = 'newest' | 'nearest' | 'price-asc' | 'price-desc';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'nearest', label: 'Nearest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];
const PAGE_SIZE = 50;

/**
 * Search (Phase 2): shops by name with Cloude, price and sort filters, in the buyer's area —
 * as a list or on an OpenStreetMap. With no words typed it lists every shop nearby.
 */
export default function BuyerSearch() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const catalogue = useCatalogue();
  const location = useUserLocation((s) => s.location);
  const recent = useRecentSearches();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [cloudeSlug, setCloudeSlug] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  // Home's search bar opens this tab with the keyboard up.
  useEffect(() => {
    if (focus) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      router.setParams({ focus: '' });
      return () => clearTimeout(t);
    }
  }, [focus]);

  const min = Number(minPrice) || undefined;
  const max = Number(maxPrice) || undefined;
  const results = useInfiniteQuery({
    queryKey: ['listings', 'search', q, cloudeSlug, min ?? null, max ?? null, location],
    queryFn: ({ pageParam }) =>
      api.listings.list({
        q: q || undefined,
        cloudeSlug: cloudeSlug ?? undefined,
        minPrice: min,
        maxPrice: max,
        page: pageParam,
        pageSize: PAGE_SIZE,
        ...nearParams(location),
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });

  const total = results.data?.pages[0]?.total ?? 0;
  const items = useMemo(() => {
    const all = results.data?.pages.flatMap((p) => p.items) ?? [];
    const withKm = all.map((l) => ({ l, km: distanceKm(location, l.latitude, l.longitude) }));
    const price = (l: ListingSummary) => (l.priceType === 'FIXED' && l.price != null ? Number(l.price) : null);
    if (sort === 'nearest') withKm.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
    if (sort === 'price-asc') withKm.sort((a, b) => (price(a.l) ?? Infinity) - (price(b.l) ?? Infinity));
    if (sort === 'price-desc') withKm.sort((a, b) => (price(b.l) ?? -Infinity) - (price(a.l) ?? -Infinity));
    return withKm;
  }, [results.data, sort, location]);

  // Categories whose name matches what's being typed — a shortcut into that Cloude.
  const typed = text.trim().toLowerCase();
  const categoryHits = useMemo(() => {
    if (typed.length < 2) return [];
    const hits: { cloudeSlug: string; cloudeName: string; icon: string; slug: string; name: string }[] = [];
    for (const c of catalogue) {
      for (const cat of c.categories) {
        if (cat.name.toLowerCase().includes(typed)) {
          hits.push({ cloudeSlug: c.slug, cloudeName: shortCloudeName(c.name), icon: c.icon, slug: cat.slug, name: cat.name });
        }
      }
    }
    return hits.slice(0, 6);
  }, [typed, catalogue]);

  const markers = useMemo<MapMarker[]>(
    () =>
      items
        .filter(({ l }) => l.latitude != null && l.longitude != null)
        .map(({ l }) => ({
          id: l.id,
          lat: l.latitude!,
          lng: l.longitude!,
          title: shopName(l),
          subtitle: [l.category?.name, l.city].filter(Boolean).join(' · '),
        })),
    [items],
  );

  function submit(term = text) {
    const t = term.trim();
    setText(t);
    setQ(t);
    if (t) recent.add(t);
    Keyboard.dismiss();
  }

  const filterCount = (sort !== 'newest' ? 1 : 0) + (min || max ? 1 : 0);
  const showSuggestions = focused && (categoryHits.length > 0 || (!typed && recent.items.length > 0));

  const header = (
    <View className="gap-3 pb-3">
      {/* Cloude filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" keyboardShouldPersistTaps="handled">
        <Chip label="All Cloudes" active={!cloudeSlug} onPress={() => setCloudeSlug(null)} />
        {catalogue.map((c) => (
          <Chip
            key={c.slug}
            label={shortCloudeName(c.name)}
            active={cloudeSlug === c.slug}
            icon={<NamedIcon name={c.icon} size={13} color={cloudeSlug === c.slug ? colors['brand-ink'] : colors.brand} />}
            onPress={() => setCloudeSlug(cloudeSlug === c.slug ? null : c.slug)}
          />
        ))}
      </ScrollView>

      <View className="flex-row items-center justify-between">
        <MutedText className="text-xs">
          {results.isPending
            ? 'Searching…'
            : `${total} ${total === 1 ? 'shop' : 'shops'}${q ? ` for “${q}”` : ''}${location ? ` near ${location.city}` : ''}`}
        </MutedText>
        <View className="flex-row rounded-full border border-border bg-surface p-0.5">
          {(['list', 'map'] as const).map((m) => {
            const Icon = m === 'list' ? List : MapIcon;
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={cn('flex-row items-center gap-1 rounded-full px-3 py-1.5', active && 'bg-brand')}
              >
                <Icon size={14} color={active ? colors['brand-ink'] : colors['ink-muted']} />
                <Text className={cn('font-body-semibold text-xs', active ? 'text-brand-ink' : 'text-ink-muted')}>
                  {m === 'list' ? 'List' : 'Map'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  const empty = results.isPending ? (
    <View className="flex-row gap-3">
      {[0, 1].map((i) => (
        <View key={i} className="flex-1 gap-2">
          <Skeleton className="aspect-[16/10] rounded-2xl" />
          <Skeleton className="h-4 w-3/4" />
        </View>
      ))}
    </View>
  ) : results.isError ? (
    <EmptyState
      title="Couldn't search right now"
      text="The server may be waking up — this can take a few seconds."
      action={<Button title="Try again" variant="outline" className="w-40" onPress={() => results.refetch()} />}
    />
  ) : (
    <EmptyState
      icon={Store}
      title={q ? `No shops found for “${q}”` : 'No shops here yet'}
      text={
        location
          ? `Try another word, another Cloude, or search all cities instead of ${location.city}.`
          : 'Try another word or Cloude.'
      }
      action={location ? <Button title="Change location" variant="outline" className="w-48" onPress={() => setPickerOpen(true)} /> : undefined}
    />
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      {/* Search bar + location */}
      <View className="gap-3 border-b border-border bg-surface px-4 pb-3 pt-3">
        <View className="flex-row items-center gap-2">
          <View className="h-12 flex-1 flex-row items-center gap-2 rounded-2xl border border-border bg-bg pl-3.5 pr-1.5">
            <Search size={18} color={colors['ink-muted']} />
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => submit()}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search shops, products, services…"
              placeholderTextColor={colors['ink-muted']}
              selectionColor={colors.brand}
              returnKeyType="search"
              autoCorrect={false}
              className="h-full flex-1 font-body text-[14px] text-ink"
            />
            {text ? (
              <Pressable
                onPress={() => {
                  setText('');
                  setQ('');
                }}
                hitSlop={8}
                className="h-8 w-8 items-center justify-center"
                accessibilityLabel="Clear search"
              >
                <X size={16} color={colors['ink-muted']} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Filters and sort"
            className={cn('h-12 w-12 items-center justify-center rounded-2xl border', filterCount ? 'border-brand bg-brand-soft' : 'border-border bg-bg')}
          >
            <SlidersHorizontal size={18} color={filterCount ? colors.brand : colors.ink} />
            {filterCount ? (
              <View className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-brand">
                <Text className="font-body-bold text-[10px] text-brand-ink">{filterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
        <LocationChip onPress={() => setPickerOpen(true)} />
      </View>

      {showSuggestions ? (
        <ScrollView className="flex-1" contentContainerClassName="p-4 gap-5" keyboardShouldPersistTaps="handled">
          {categoryHits.length > 0 ? (
            <View>
              <Text className="mb-2 font-body-semibold text-[11px] uppercase tracking-wider text-ink-muted">Categories</Text>
              <View className="overflow-hidden rounded-2xl border border-border bg-surface">
                {categoryHits.map((h, i) => (
                  <Pressable
                    key={`${h.cloudeSlug}-${h.slug}`}
                    onPress={() => router.push({ pathname: '/cloudes/[slug]', params: { slug: h.cloudeSlug, category: h.slug } })}
                    className={cn('flex-row items-center gap-3 px-4 py-3', i > 0 && 'border-t border-border')}
                  >
                    <NamedIcon name={h.icon} size={16} color={colors.brand} />
                    <View className="min-w-0 flex-1">
                      <Text className="text-sm" numberOfLines={1}>
                        {h.name}
                      </Text>
                      <MutedText className="text-xs">in {h.cloudeName}</MutedText>
                    </View>
                  </Pressable>
                ))}
              </View>
              {typed ? (
                <Button className="mt-3" title={`Search shops for “${text.trim()}”`} variant="outline" onPress={() => submit()} />
              ) : null}
            </View>
          ) : null}
          {!typed && recent.items.length > 0 ? (
            <View>
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="font-body-semibold text-[11px] uppercase tracking-wider text-ink-muted">Recent searches</Text>
                <Pressable onPress={recent.clear} hitSlop={8}>
                  <Text className="font-body-semibold text-xs text-brand">Clear</Text>
                </Pressable>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {recent.items.map((r) => (
                  <Chip key={r} label={r} icon={<Clock size={12} color={colors['ink-muted']} />} onPress={() => submit(r)} />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      ) : mode === 'map' ? (
        <View className="flex-1">
          <View className="px-4 pt-3">{header}</View>
          <View className="flex-1">
            {results.isPending ? (
              <ActivityIndicator className="mt-10" color={colors.brand} />
            ) : (
              <OsmMap
                markers={markers}
                me={location?.lat != null && location.lng != null ? { lat: location.lat, lng: location.lng } : null}
                zoom={14}
                onMarkerPress={(id) => router.push({ pathname: '/listing/[id]', params: { id } })}
              />
            )}
            {!results.isPending && markers.length < items.length ? (
              <View className="absolute bottom-3 left-3 right-3 rounded-xl bg-surface/95 px-3 py-2">
                <MutedText className="text-center text-xs">
                  {`${items.length - markers.length} of ${items.length} shops haven't pinned their location yet — see them in List.`}
                </MutedText>
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={({ l }) => l.id}
          columnWrapperClassName="gap-3"
          renderItem={({ item, index }) => (
            <>
              <ShopCard listing={item.l} distanceKm={item.km} />
              {index === items.length - 1 && items.length % 2 === 1 ? <View className="flex-1" /> : null}
            </>
          )}
          ItemSeparatorComponent={() => <View className="h-3" />}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={results.isFetchingNextPage ? <ActivityIndicator className="mt-4" color={colors.brand} /> : undefined}
          onEndReached={() => {
            if (results.hasNextPage && !results.isFetchingNextPage) void results.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          contentContainerClassName="p-4 pb-10"
          keyboardShouldPersistTaps="handled"
          onRefresh={() => void results.refetch()}
          refreshing={results.isRefetching && !results.isFetchingNextPage}
        />
      )}

      {/* Filters */}
      <Modal visible={filtersOpen} animationType="slide" transparent onRequestClose={() => setFiltersOpen(false)} statusBarTranslucent>
        <Pressable className="flex-1 bg-black/50" onPress={() => setFiltersOpen(false)} />
        <View className="rounded-t-3xl bg-surface px-5 pt-3" style={{ paddingBottom: insets.bottom + 20 }}>
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-border" />
          <Text className="font-display text-lg">Sort & filter</Text>

          <Text className="mb-2 mt-4 font-body-semibold text-[13px]">Sort by</Text>
          <View className="flex-row flex-wrap gap-2">
            {SORTS.map((s) => (
              <Chip key={s.value} label={s.label} active={sort === s.value} onPress={() => setSort(s.value)} />
            ))}
          </View>
          {sort === 'nearest' && (location?.lat == null || location.lng == null) ? (
            <MutedText className="mt-2 text-xs">Use “Use my current location” in the location picker to sort by distance.</MutedText>
          ) : null}

          <Text className="mb-2 mt-5 font-body-semibold text-[13px]">Price (₹)</Text>
          <View className="flex-row gap-3">
            <Input className="flex-1" placeholder="Min" keyboardType="number-pad" value={minPrice} onChangeText={(v) => setMinPrice(v.replace(/\D/g, ''))} />
            <Input className="flex-1" placeholder="Max" keyboardType="number-pad" value={maxPrice} onChangeText={(v) => setMaxPrice(v.replace(/\D/g, ''))} />
          </View>
          <MutedText className="mt-2 text-xs">Shops showing “Contact for price” are hidden while a price is set.</MutedText>

          <View className="mt-6 flex-row gap-3">
            <Button
              className="flex-1"
              title="Reset"
              variant="outline"
              onPress={() => {
                setSort('newest');
                setMinPrice('');
                setMaxPrice('');
              }}
            />
            <Button className="flex-1" title="Show shops" onPress={() => setFiltersOpen(false)} />
          </View>
        </View>
      </Modal>

      <LocationSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </SafeAreaView>
  );
}

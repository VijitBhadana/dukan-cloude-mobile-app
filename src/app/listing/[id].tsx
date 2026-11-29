import { useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Heart,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
  Share2,
  Store,
  User,
  X,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OsmMap } from '@/components/browse/osm-map';
import { EmptyState, goBack, IconButton, Skeleton, TopBar } from '@/components/browse/parts';
import { Photo } from '@/components/browse/photo';
import { ProductSheet } from '@/components/browse/product-sheet';
import { ProductTile } from '@/components/browse/product-tile';
import { BookingSheet } from '@/components/shop/booking-sheet';
import { TransportBookingSheet } from '@/components/shop/transport-booking-sheet';
import { useCartActions, useMe } from '@/lib/cart';
import { effectivePriceUnit, getBookingKind, getRentSubject, type BookingDetails } from '@/lib/domain/booking-details';
import { getPropertyType } from '@/lib/domain/property-details';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { Product } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { cn } from '@/lib/cn';
import { FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import { CATALOGUE_EMPTY, CATALOGUE_TITLE, productView, shopKind } from '@/lib/domain/product-view';
import { formatDate, shopName, shortCloudeName } from '@/lib/format';
import { distanceKm, formatDistance, useUserLocation } from '@/lib/location/store';
import { listingUrl, shareLink } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';
import { useSavedShop } from '@/lib/wishlist';

const STATUS: Record<string, { label: string; dot: string }> = {
  ACTIVE: { label: 'Live', dot: 'bg-emerald-400' },
  BOOKED: { label: 'Booked', dot: 'bg-brand' },
  SOLD: { label: 'Sold', dot: 'bg-zinc-400' },
  EXPIRED: { label: 'Expired', dot: 'bg-zinc-400' },
  DRAFT: { label: 'Draft', dot: 'bg-amber-400' },
};

// Product search box appears once a catalogue is this long.
const SEARCH_FROM = 7;

/** A shop page (website: app/listing/[id]/page.tsx) — the shop, where it is, and its catalogue. */
export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuth((s) => s.user);
  const location = useUserLocation((s) => s.location);
  const { saved, toggle, canShow } = useSavedShop(id);
  const [openProduct, setOpenProduct] = useState<Product | null>(null);
  const [query, setQuery] = useState('');
  const [showFullAbout, setShowFullAbout] = useState(false);
  // Buying: the item whose booking form is open, the one being added, and what was added.
  const [bookingFor, setBookingFor] = useState<Product | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
  const { add } = useCartActions();
  const { data: me } = useMe();

  const { data: listing, isPending, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => api.listings.byId(id),
    enabled: !!id,
  });

  const ctx = { cloudeSlug: listing?.cloude?.slug, categorySlug: listing?.category?.slug };
  const kind = shopKind(ctx);
  const views = useMemo(
    () => new Map((listing?.products ?? []).map((p) => [p.id, productView(p, ctx)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [listing],
  );
  const onProduct = useCallback((p: Product) => setOpenProduct(p), []);
  const bookingKind = getBookingKind(ctx.cloudeSlug, ctx.categorySlug);

  /** Buy / Book / Rent — the website's handleBuy: log in first, booking items fill a form first. */
  async function handleBuy(p: Product) {
    if (!user) {
      setOpenProduct(null);
      router.push('/(auth)/login');
      return;
    }
    if (user.role !== 'BUYER') {
      Alert.alert('Buyer account needed', 'Orders are placed from a buyer account. Log in as a buyer to buy from shops.');
      return;
    }
    if (me?.isSuspended) {
      Alert.alert('Account suspended', 'Your account is suspended, so you can’t place orders right now. Please contact support.');
      return;
    }
    if (bookingKind) {
      setOpenProduct(null);
      setBookingFor(p);
      return;
    }
    setAddingId(p.id);
    try {
      await add.mutateAsync({ productId: p.id });
      setAddedIds((prev) => new Set(prev).add(p.id));
    } catch (err) {
      Alert.alert('Could not add it', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setAddingId(null);
    }
  }

  async function saveBooking(details: BookingDetails) {
    if (!bookingFor) return;
    await add.mutateAsync({ productId: bookingFor.id, bookingDetails: details });
    setAddedIds((prev) => new Set(prev).add(bookingFor.id));
    setBookingFor(null);
    Alert.alert('Added to your bucket list', 'Open your bucket list to place the order.', [
      { text: 'Keep browsing', style: 'cancel' },
      { text: 'View bucket list', onPress: () => router.navigate('/(buyer)/cart') },
    ]);
  }

  if (isPending) {
    return (
      <View className="flex-1">
        <Skeleton className="h-64 rounded-none" />
        <View className="gap-3 p-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </View>
        <View className="absolute left-3" style={{ top: insets.top + 8 }}>
          <IconButton icon={ArrowLeft} label="Back" onImage onPress={goBack} />
        </View>
      </View>
    );
  }

  if (isError || !listing) {
    const gone = error instanceof ApiError && error.status === 404;
    return (
      <View className="flex-1">
        <TopBar title="Shop" />
        <View className="p-4">
          <EmptyState
            icon={Store}
            title={gone ? 'This shop is no longer available' : "Couldn't load this shop"}
            text={gone ? 'The seller may have removed it.' : 'Check your internet — the server may be waking up.'}
            action={gone ? undefined : <Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />}
          />
        </View>
      </View>
    );
  }

  const name = shopName(listing);
  const status = STATUS[listing.status];
  const isOwner = user?.id === listing.sellerId;
  const km = distanceKm(location, listing.latitude, listing.longitude);
  const hasPin = listing.latitude != null && listing.longitude != null;
  const place = [listing.city, listing.pincode].filter(Boolean).join(' · ');
  const q = query.trim().toLowerCase();
  const products = q ? listing.products.filter((p) => `${p.name} ${p.description ?? ''}`.toLowerCase().includes(q)) : listing.products;
  const productRows: Product[][] = [];
  for (let i = 0; i < products.length; i += 2) productRows.push(products.slice(i, i + 2));
  const about = listing.description?.trim();

  return (
    <View className="flex-1">
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      >
        {/* Cover */}
        <View className="h-64">
          <Photo uri={listing.coverImageUrl || FALLBACK_LISTING_IMAGE} width={1200} shade="full" label={name} />
          <View className="absolute inset-x-3 flex-row items-center justify-between" style={{ top: insets.top + 8 }}>
            <IconButton icon={ArrowLeft} label="Back" onImage onPress={goBack} />
            <View className="flex-row gap-2">
              <IconButton icon={Share2} label="Share" onImage onPress={() => shareLink(name, listingUrl(listing.id))} />
              {canShow && !isOwner ? (
                <IconButton
                  icon={Heart}
                  label={saved ? 'Remove from saved shops' : 'Save shop'}
                  onImage
                  color={saved ? '#F43F5E' : '#fff'}
                  fill={saved ? '#F43F5E' : 'transparent'}
                  onPress={toggle}
                />
              ) : null}
            </View>
          </View>
          {status ? (
            <View className="absolute bottom-4 right-4 flex-row items-center gap-1.5 rounded-full bg-black/45 px-3 py-1">
              <View className={cn('h-2 w-2 rounded-full', status.dot)} />
              <Text className="font-body-semibold text-xs text-white">{status.label}</Text>
            </View>
          ) : null}
        </View>

        <View className="px-4">
          {/* Name block */}
          <View className="-mt-8 h-16 w-16 items-center justify-center rounded-2xl border-4 border-surface bg-brand">
            <Text className="font-display-extrabold text-2xl text-brand-ink">{name.trim().charAt(0).toUpperCase() || 'S'}</Text>
          </View>
          {listing.cloude ? (
            <View className="mt-3 flex-row items-center gap-1.5">
              <Store size={13} color={colors.brand} />
              <Text className="font-body-semibold text-xs uppercase tracking-wider text-brand">{shortCloudeName(listing.cloude.name)}</Text>
            </View>
          ) : null}
          <Text className="mt-1 font-display-extrabold text-2xl leading-tight">{name}</Text>
          {listing.shopName && listing.title && listing.title !== listing.shopName ? (
            <MutedText className="mt-1 text-[15px]">{listing.title}</MutedText>
          ) : null}

          {isOwner ? (
            <View className="mt-3 flex-row items-center gap-2 rounded-xl bg-brand-soft px-3 py-2">
              <Check size={15} color={colors.brand} />
              <Text className="flex-1 text-[13px]">This is your shop — this is how buyers see it.</Text>
              <Pressable onPress={() => router.push({ pathname: '/seller/manage/[id]', params: { id: listing.id } })} hitSlop={6}>
                <Text className="font-body-semibold text-xs text-brand">Manage</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Quick facts */}
          <View className="mt-4 flex-row flex-wrap gap-2.5">
            <Fact icon={LayoutGrid} label="Category" value={listing.category?.name || '—'} />
            <Fact icon={MapPin} label="Location" value={place || '—'} />
            {km != null ? <Fact icon={Navigation} label="Distance" value={`${formatDistance(km)} away`} highlight /> : null}
            <Fact icon={CalendarDays} label="Listed on" value={formatDate(listing.createdAt)} />
          </View>

          {/* About */}
          {about ? (
            <Card className="mt-4 p-4">
              <Text className="mb-1.5 font-body-semibold text-[11px] uppercase tracking-wider text-ink-muted">About this shop</Text>
              <Text className="text-sm leading-relaxed" numberOfLines={showFullAbout ? undefined : 4}>
                {about}
              </Text>
              {about.length > 180 ? (
                <Pressable onPress={() => setShowFullAbout((v) => !v)} hitSlop={6} className="mt-1.5 self-start">
                  <Text className="font-body-semibold text-xs text-brand">{showFullAbout ? 'Show less' : 'Read more'}</Text>
                </Pressable>
              ) : null}
            </Card>
          ) : null}

          {/* Catalogue */}
          <View className="mt-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="font-display text-lg">{CATALOGUE_TITLE[kind]}</Text>
              <MutedText className="text-xs">{listing.products.length} listed</MutedText>
            </View>
            {listing.products.length >= SEARCH_FROM ? (
              <View className="mb-3 h-11 flex-row items-center gap-2 rounded-xl border border-border bg-surface px-3">
                <Search size={16} color={colors['ink-muted']} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={`Search in ${name}…`}
                  placeholderTextColor={colors['ink-muted']}
                  selectionColor={colors.brand}
                  className="h-full flex-1 font-body text-[14px] text-ink"
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                    <X size={16} color={colors['ink-muted']} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {listing.products.length === 0 ? (
              <MutedText className="rounded-2xl border border-dashed border-border p-5 text-center">{CATALOGUE_EMPTY[kind]}</MutedText>
            ) : products.length === 0 ? (
              <MutedText className="p-4 text-center">Nothing matches “{query.trim()}”.</MutedText>
            ) : (
              <View className="gap-2.5">
                {productRows.map((row) => (
                  <View key={row[0].id} className="flex-row gap-2.5">
                    {row.map((p) => (
                      <ProductTile key={p.id} product={p} view={views.get(p.id)!} onPress={onProduct} />
                    ))}
                    {row.length === 1 ? <View className="flex-1" /> : null}
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Where it is */}
          <View className="mt-6">
            <Text className="mb-3 font-display text-lg">Location</Text>
            <Card className="overflow-hidden">
              {hasPin ? (
                <OsmMap
                  markers={[{ id: listing.id, lat: listing.latitude!, lng: listing.longitude!, title: name }]}
                  me={location?.lat != null && location.lng != null ? { lat: location.lat, lng: location.lng } : null}
                  center={{ lat: listing.latitude!, lng: listing.longitude! }}
                  zoom={15}
                  interactive={false}
                  height={170}
                />
              ) : null}
              <View className="flex-row items-center gap-3 p-3.5">
                <MapPin size={18} color={colors.brand} />
                <View className="min-w-0 flex-1">
                  <Text className="font-body-semibold text-sm">{place || 'Location not shared'}</Text>
                  {km != null ? <MutedText className="text-xs">{formatDistance(km)} from you</MutedText> : null}
                </View>
                {hasPin ? (
                  <Pressable
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/maps/dir/?api=1&destination=${listing.latitude},${listing.longitude}`,
                      )
                    }
                    accessibilityRole="button"
                    className="flex-row items-center gap-1.5 rounded-full bg-brand px-3.5 py-2"
                  >
                    <Navigation size={14} color={colors['brand-ink']} />
                    <Text className="font-body-semibold text-xs text-brand-ink">Directions</Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>
          </View>

          {/* Seller */}
          <View className="mt-6">
            <Text className="mb-3 font-display text-lg">Seller</Text>
            <Card className="p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
                  <Text className="font-display text-lg text-brand-ink">{listing.seller.name.trim().charAt(0).toUpperCase() || 'S'}</Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="font-body-semibold text-[15px]" numberOfLines={1}>
                    {listing.seller.name}
                  </Text>
                  <MutedText className="text-xs">
                    Member since {new Date(listing.seller.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                    {listing.seller.city ? ` · ${listing.seller.city}` : ''}
                  </MutedText>
                </View>
                <User size={18} color={colors['ink-muted']} />
              </View>
              {!isOwner ? (
                <>
                  <Button
                    className="mt-4"
                    title="Chat with seller — coming soon"
                    variant="outline"
                    disabled
                    icon={<MessageCircle size={17} color={colors.ink} />}
                  />
                  <MutedText className="mt-2 text-center text-xs">Chat with the seller arrives in the next app update.</MutedText>
                </>
              ) : null}
            </Card>
          </View>

          {listing.cloude ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/cloudes/[slug]',
                  params: { slug: listing.cloude!.slug, ...(listing.category ? { category: listing.category.slug } : {}) },
                })
              }
              className="mt-5 flex-row items-center justify-center gap-1.5 py-2"
              accessibilityRole="button"
            >
              <Text className="font-body-semibold text-[13px] text-brand">
                More in {listing.category?.name ?? shortCloudeName(listing.cloude.name)} →
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <ProductSheet
        product={openProduct}
        view={openProduct ? (views.get(openProduct.id) ?? null) : null}
        listingId={listing.id}
        buy={
          openProduct
            ? {
                show: !isOwner,
                websiteOnly: kind === 'FINANCE',
                busy: addingId === openProduct.id,
                added: addedIds.has(openProduct.id),
                onBuy: () => handleBuy(openProduct),
                onViewCart: () => {
                  setOpenProduct(null);
                  router.navigate('/(buyer)/cart');
                },
              }
            : undefined
        }
        onClose={() => setOpenProduct(null)}
      />

      {bookingFor && bookingKind === 'TRANSPORT' ? (
        <TransportBookingSheet
          visible
          productName={bookingFor.name}
          transport={bookingFor.transportDetails}
          onClose={() => setBookingFor(null)}
          onSubmit={saveBooking}
        />
      ) : null}
      {bookingFor && bookingKind && bookingKind !== 'TRANSPORT' ? (
        <BookingSheet
          visible
          kind={bookingKind}
          productName={bookingFor.name}
          unitPrice={bookingFor.priceType === 'FIXED' && bookingFor.price != null ? Number(bookingFor.price) : null}
          priceUnit={effectivePriceUnit(bookingKind, bookingFor.priceUnit)}
          property={bookingFor.propertyDetails}
          propertyType={getPropertyType(ctx.cloudeSlug, ctx.categorySlug)}
          rentSubject={getRentSubject(ctx.cloudeSlug, ctx.categorySlug)}
          onClose={() => setBookingFor(null)}
          onSubmit={saveBooking}
        />
      ) : null}
    </View>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className="min-w-[46%] flex-1 flex-row items-center gap-2.5 rounded-2xl border border-border bg-surface p-3">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-brand-soft">
        <Icon size={16} color={colors.brand} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[10px] uppercase tracking-wide text-ink-muted">{label}</Text>
        <Text className={cn('font-body-semibold text-[13px] leading-snug', highlight && 'text-brand')} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

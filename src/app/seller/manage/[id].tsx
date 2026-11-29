import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ExternalLink, Eye, Package, Pencil, Plus, Trash2, Wrench } from 'lucide-react-native';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { EmptyState, IconButton, Skeleton, TopBar } from '@/components/browse/parts';
import { Photo } from '@/components/browse/photo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { Product } from '@/lib/api/types';
import { CATALOGUE_TITLE, productView, shopKind, websiteOnlyProduct } from '@/lib/domain/product-view';
import { shopName } from '@/lib/format';
import { MY_SHOPS_KEY } from '@/lib/seller';
import { listingUrl, openWebsite } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';

/** A shop's catalogue for its seller (website: shop-products-section.tsx owner view). */
export default function ManageShop() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const listing = useQuery({ queryKey: ['listing', id], queryFn: () => api.listings.byId(id), enabled: !!id });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['listing', id] });
    void qc.invalidateQueries({ queryKey: MY_SHOPS_KEY });
  };
  const remove = useMutation({
    mutationFn: (productId: string) => api.products.remove(productId),
    onSuccess: refresh,
    onError: (err) => Alert.alert('Could not delete it', err instanceof ApiError ? err.message : 'Please try again.'),
  });
  const removeAll = useMutation({
    mutationFn: () => api.products.removeAllForShop(id),
    onSuccess: refresh,
    onError: (err) => Alert.alert('Could not delete everything', err instanceof ApiError ? err.message : 'Please try again.'),
  });

  const data = listing.data;
  const ctx = { cloudeSlug: data?.cloude?.slug, categorySlug: data?.category?.slug };
  const kind = shopKind(ctx);
  const products = data?.products ?? [];

  function edit(p?: Product) {
    if (p && websiteOnlyProduct(p)) {
      Alert.alert('Edit on the website', 'This item has details (doctor / course / scheme) that can only be edited on the website for now.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open website', onPress: () => openWebsite(listingUrl(id)) },
      ]);
      return;
    }
    router.push({ pathname: '/seller/product', params: { listingId: id, ...(p ? { productId: p.id } : {}) } });
  }

  function confirmDelete(p: Product) {
    Alert.alert(`Delete "${p.name}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(p.id) },
    ]);
  }

  function confirmDeleteAll() {
    Alert.alert(`Delete all ${products.length} items?`, 'Every product in this shop will be removed. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: () => removeAll.mutate() },
    ]);
  }

  return (
    <View className="flex-1">
      <TopBar
        title={data ? shopName(data) : 'My shop'}
        subtitle={data?.category?.name}
        right={data ? <IconButton icon={Eye} label="View as buyer" onPress={() => router.push({ pathname: '/listing/[id]', params: { id } })} /> : undefined}
      />
      <FlatList
        data={products}
        keyExtractor={(p) => p.id}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponent={
          <View className="mb-4 gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="font-display text-lg">{CATALOGUE_TITLE[kind]}</Text>
              <MutedText className="text-xs">{products.length} listed</MutedText>
            </View>
            <Button title="Add a product / service" icon={<Plus size={17} color={colors['brand-ink']} />} onPress={() => edit()} disabled={!data} />
            {kind === 'CLINIC' || kind === 'EDUCATION' || kind === 'FINANCE' ? (
              <View className="gap-2 rounded-xl bg-brand-soft p-3">
                <Text className="text-xs leading-snug text-brand">
                  {kind === 'CLINIC'
                    ? 'Doctors (with timings and registration) and medicines'
                    : kind === 'EDUCATION'
                      ? 'Courses, classes, counselling and books'
                      : 'Loan schemes, policies and investment plans'}{' '}
                  are added from the website for now — here you can add plain products and services.
                </Text>
                <Pressable onPress={() => openWebsite(listingUrl(id))} className="flex-row items-center gap-1.5 self-start">
                  <ExternalLink size={13} color={colors.brand} />
                  <Text className="font-body-semibold text-xs text-brand">Open my shop on the website</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item: p }) => {
          const view = productView(p, ctx);
          return (
            <Card className="flex-row items-center gap-3 p-3">
              <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-brand-soft">
                {p.imageUrl ? <Photo uri={p.imageUrl} width={200} /> : p.isService ? <Wrench size={20} color={colors.brand} /> : <Package size={20} color={colors.brand} />}
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-body-semibold text-sm" numberOfLines={2}>
                  {p.name}
                </Text>
                <Text className="font-body-bold text-xs text-brand" numberOfLines={1}>
                  {view.priceText}
                </Text>
                {view.badge ? <MutedText className="text-[11px]">{view.badge}</MutedText> : null}
              </View>
              <IconButton icon={Pencil} label={`Edit ${p.name}`} onPress={() => edit(p)} />
              <IconButton icon={Trash2} label={`Delete ${p.name}`} color={colors.accent} onPress={() => confirmDelete(p)} disabled={remove.isPending} />
            </Card>
          );
        }}
        ListEmptyComponent={
          listing.isPending ? (
            <View className="gap-3">
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="h-20 rounded-2xl" />
            </View>
          ) : listing.isError ? (
            <EmptyState title="Couldn't load this shop" action={<Button title="Try again" variant="outline" className="w-40" onPress={() => listing.refetch()} />} />
          ) : (
            <EmptyState icon={Package} title="No products yet" text="Add your first product or service so buyers can see what you sell and order it." />
          )
        }
        ListFooterComponent={
          products.length > 1 ? (
            <Pressable onPress={confirmDeleteAll} disabled={removeAll.isPending} className="mt-6 flex-row items-center justify-center gap-1.5 py-2">
              <Trash2 size={14} color={colors.accent} />
              <Text className="font-body-semibold text-xs text-accent">{removeAll.isPending ? 'Deleting…' : 'Delete all items'}</Text>
            </Pressable>
          ) : undefined
        }
        contentContainerClassName="p-4 pb-10"
        refreshControl={<RefreshControl refreshing={listing.isRefetching} onRefresh={() => void listing.refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      />
    </View>
  );
}

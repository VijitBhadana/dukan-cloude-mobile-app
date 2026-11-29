import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Eye, MapPin, Package, Plus, Store, Trash2 } from 'lucide-react-native';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, Skeleton } from '@/components/browse/parts';
import { Photo } from '@/components/browse/photo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { MyListing } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import { shortCloudeName, shopName } from '@/lib/format';
import { LISTING_STATUS, MY_SHOPS_KEY, useMyShops } from '@/lib/seller';
import { useTheme } from '@/lib/theme/theme-provider';

/** The seller's shops (website: my-shops-menu.tsx) — open one to manage its products. */
export default function MyShops() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const shops = useMyShops();

  const remove = useMutation({
    mutationFn: (id: string) => api.listings.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: MY_SHOPS_KEY }),
    onError: (err) => Alert.alert('Could not delete the shop', err instanceof ApiError ? err.message : 'Please try again.'),
  });

  function confirmDelete(shop: MyListing) {
    const name = shopName(shop);
    Alert.alert(`Delete "${name}"?`, 'All its products, orders and chats will be deleted too. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(shop.id) },
    ]);
  }

  function renderShop({ item: shop }: { item: MyListing }) {
    const status = LISTING_STATUS[shop.status];
    const deleting = remove.isPending && remove.variables === shop.id;
    return (
      <Card className={cn('overflow-hidden', deleting && 'opacity-50')}>
        <Pressable onPress={() => router.push({ pathname: '/seller/manage/[id]', params: { id: shop.id } })} className="flex-row gap-3 p-3">
          <View className="h-20 w-20 overflow-hidden rounded-xl">
            <Photo uri={shop.coverImageUrl || FALLBACK_LISTING_IMAGE} width={200} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-display text-base" numberOfLines={1}>
              {shopName(shop)}
            </Text>
            <MutedText className="text-xs" numberOfLines={1}>
              {shop.cloude ? shortCloudeName(shop.cloude.name) : ''}
              {shop.category ? ` · ${shop.category.name}` : ''}
            </MutedText>
            <View className="mt-1.5 flex-row flex-wrap items-center gap-x-3 gap-y-1">
              {status ? (
                <View className="flex-row items-center gap-1">
                  <View className={cn('h-2 w-2 rounded-full', status.dot)} />
                  <Text className="font-body-semibold text-xs">{status.label}</Text>
                </View>
              ) : null}
              <View className="flex-row items-center gap-1">
                <Package size={12} color={colors['ink-muted']} />
                <MutedText className="text-xs">{shop._count?.products ?? 0} items</MutedText>
              </View>
              {shop.city ? (
                <View className="flex-row items-center gap-1">
                  <MapPin size={12} color={colors['ink-muted']} />
                  <MutedText className="text-xs">{shop.city}</MutedText>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
        <View className="flex-row border-t border-border">
          <Pressable
            onPress={() => router.push({ pathname: '/seller/manage/[id]', params: { id: shop.id } })}
            className="flex-1 flex-row items-center justify-center gap-1.5 py-3"
            accessibilityRole="button"
          >
            <Package size={15} color={colors.brand} />
            <Text className="font-body-semibold text-xs text-brand">Products</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/listing/[id]', params: { id: shop.id } })}
            className="flex-1 flex-row items-center justify-center gap-1.5 border-l border-border py-3"
            accessibilityRole="button"
          >
            <Eye size={15} color={colors.ink} />
            <Text className="font-body-semibold text-xs">View</Text>
          </Pressable>
          <Pressable
            onPress={() => confirmDelete(shop)}
            disabled={remove.isPending}
            className="flex-1 flex-row items-center justify-center gap-1.5 border-l border-border py-3"
            accessibilityRole="button"
            accessibilityLabel={`Delete ${shopName(shop)}`}
          >
            <Trash2 size={15} color={colors.accent} />
            <Text className="font-body-semibold text-xs text-accent">Delete</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <FlatList
        data={shops.data ?? []}
        keyExtractor={(s) => s.id}
        renderItem={renderShop}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponent={
          <View className="mb-4 flex-row items-center justify-between gap-3">
            <Heading>My shops</Heading>
            {(shops.data ?? []).length > 0 ? (
              <Button title="New shop" className="h-10 w-36" icon={<Plus size={16} color={colors['brand-ink']} />} onPress={() => router.push('/seller/new-shop')} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          shops.isPending ? (
            <View className="gap-3">
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
            </View>
          ) : shops.isError ? (
            <EmptyState title="Couldn't load your shops" action={<Button title="Try again" variant="outline" className="w-40" onPress={() => shops.refetch()} />} />
          ) : (
            <EmptyState
              icon={Store}
              title="No shop yet"
              text="Open your shop in a couple of minutes — pick a Cloude, add details, location and go live. It's free."
              action={<Button title="Open a shop" className="w-48" icon={<Plus size={17} color={colors['brand-ink']} />} onPress={() => router.push('/seller/new-shop')} />}
            />
          )
        }
        contentContainerClassName="p-4 pb-10"
        refreshControl={<RefreshControl refreshing={shops.isRefetching} onRefresh={() => void shops.refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      />
    </SafeAreaView>
  );
}

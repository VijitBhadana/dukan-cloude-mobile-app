import { router } from 'expo-router';
import { Heart, LogIn } from 'lucide-react-native';
import { FlatList, RefreshControl, View } from 'react-native';
import { EmptyState, Skeleton, TopBar } from '@/components/browse/parts';
import { ShopCard } from '@/components/browse/shop-card';
import { Button } from '@/components/ui/button';
import type { ListingSummary } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { distanceKm, useUserLocation } from '@/lib/location/store';
import { useTheme } from '@/lib/theme/theme-provider';
import { useWishlist } from '@/lib/wishlist';

/** Shops the buyer saved with the heart button (backend wishlist). */
export default function WishlistScreen() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const location = useUserLocation((s) => s.location);
  const { data, isPending, isError, refetch, isRefetching } = useWishlist();
  // Rows whose shop was removed come back without one; the optimistic row has none yet.
  const shops: ListingSummary[] = (data ?? []).map((w) => w.listing).filter((l): l is ListingSummary => !!l?.id);

  if (!user) {
    return (
      <View className="flex-1">
        <TopBar title="Saved shops" />
        <View className="p-4">
          <EmptyState
            icon={Heart}
            title="Save shops you like"
            text="Log in to keep a list of shops and come back to them any time."
            action={
              <Button title="Log in" className="w-40" icon={<LogIn size={17} color={colors['brand-ink']} />} onPress={() => router.push('/(auth)/login')} />
            }
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <TopBar title="Saved shops" subtitle={shops.length ? `${shops.length} saved` : undefined} />
      <FlatList
        data={shops}
        numColumns={2}
        keyExtractor={(l) => l.id}
        columnWrapperClassName="gap-3"
        renderItem={({ item, index }) => (
          <>
            <ShopCard listing={item} distanceKm={distanceKm(location, item.latitude, item.longitude)} />
            {index === shops.length - 1 && shops.length % 2 === 1 ? <View className="flex-1" /> : null}
          </>
        )}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListEmptyComponent={
          isPending ? (
            <View className="flex-row gap-3">
              <Skeleton className="aspect-[3/4] flex-1 rounded-2xl" />
              <Skeleton className="aspect-[3/4] flex-1 rounded-2xl" />
            </View>
          ) : isError ? (
            <EmptyState
              title="Couldn't load your saved shops"
              action={<Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />}
            />
          ) : (
            <EmptyState
              icon={Heart}
              title="No saved shops yet"
              text="Tap the heart on any shop to save it here."
              action={<Button title="Browse shops" className="w-44" onPress={() => router.navigate('/(buyer)/home')} />}
            />
          )
        }
        contentContainerClassName="p-4 pb-10"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      />
    </View>
  );
}

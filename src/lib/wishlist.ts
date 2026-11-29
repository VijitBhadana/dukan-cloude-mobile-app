// Saved shops — the backend's wishlist (GET/POST/DELETE /wishlist). Guests are sent to log
// in first, like every "needs an account" action on the website.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { api } from './api/endpoints';
import type { WishlistItem } from './api/types';
import { useAuth } from './auth/store';

const KEY = ['wishlist'];

/** Only buyers keep a wishlist (sellers / delivery partners browse but don't save). */
function canSave(role: string | undefined) {
  return !role || role === 'BUYER';
}

export function useWishlist() {
  const user = useAuth((s) => s.user);
  return useQuery({
    queryKey: KEY,
    queryFn: api.wishlist.mine,
    enabled: !!user && canSave(user.role),
    staleTime: 60_000,
  });
}

/** Whether a shop is saved, and a toggle that updates the heart straight away. */
export function useSavedShop(listingId: string) {
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const { data } = useWishlist();
  const saved = !!data?.some((w) => w.listingId === listingId);

  const mutation = useMutation({
    mutationFn: (save: boolean) => (save ? api.wishlist.add(listingId) : api.wishlist.remove(listingId)),
    onMutate: async (save) => {
      await qc.cancelQueries({ queryKey: KEY });
      const previous = qc.getQueryData<WishlistItem[]>(KEY);
      if (previous && !save) qc.setQueryData(KEY, previous.filter((w) => w.listingId !== listingId));
      if (previous && save) {
        // A placeholder row so the heart fills at once; the refetch brings the real one.
        qc.setQueryData(KEY, [
          { id: `pending-${listingId}`, listingId, createdAt: new Date().toISOString(), listing: null as never },
          ...previous,
        ]);
      }
      return { previous };
    },
    onError: (_err, _save, ctx) => {
      if (ctx?.previous) qc.setQueryData(KEY, ctx.previous);
      Alert.alert('Could not update your saved shops', 'Please check your internet and try again.');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  function toggle() {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    if (!canSave(user.role)) {
      Alert.alert('Saved shops are for buyers', 'Log in with a buyer account to save shops.');
      return;
    }
    mutation.mutate(!saved);
  }

  return { saved, toggle, canShow: canSave(user?.role) };
}

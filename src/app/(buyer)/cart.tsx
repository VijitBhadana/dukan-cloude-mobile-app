import { router } from 'expo-router';
import { AlertTriangle, LogIn, Minus, Package, Pencil, Plus, ShoppingBasket, Store, Trash2, Wrench } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, Skeleton } from '@/components/browse/parts';
import { Photo } from '@/components/browse/photo';
import { BookingSheet } from '@/components/shop/booking-sheet';
import { BookingSummary } from '@/components/shop/booking-summary';
import { CheckoutSheet } from '@/components/shop/checkout-sheet';
import { TransportBookingSheet } from '@/components/shop/transport-booking-sheet';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading, MutedText, Text } from '@/components/ui/text';
import type { BookingDetails, CartItem } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { bookingKindOf, cartPriceText, summarizeCart, useCart, useCartActions, useMe } from '@/lib/cart';
import { effectivePriceUnit, getRentSubject } from '@/lib/domain/booking-details';
import { conditionLabel } from '@/lib/domain/item-condition';
import { getPropertyType } from '@/lib/domain/property-details';
import { useTheme } from '@/lib/theme/theme-provider';

/** The buyer's bucket list (website: app/bucket-list/page.tsx, cart half) — then checkout. */
export default function CartScreen() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const { data: items, isPending, isError, refetch, isRefetching } = useCart();
  const { data: me } = useMe();
  const { add, setQuantity, remove } = useCartActions();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [editing, setEditing] = useState<CartItem | null>(null);
  const summary = useMemo(() => summarizeCart(items ?? []), [items]);

  if (!user) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="p-4">
          <Heading>Bucket list</Heading>
          <View className="mt-6">
            <EmptyState
              icon={ShoppingBasket}
              title="Your bucket list is waiting"
              text="Log in to see items you've added from shops."
              action={<Button title="Log in" className="w-40" icon={<LogIn size={17} color={colors['brand-ink']} />} onPress={() => router.push('/(auth)/login')} />}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (user.role !== 'BUYER') {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="p-4">
          <Heading>Bucket list</Heading>
          <MutedText className="mt-6">The bucket list is for buyer accounts. Switch to a buyer account to use it.</MutedText>
        </View>
      </SafeAreaView>
    );
  }

  async function saveBooking(details: BookingDetails) {
    if (!editing) return;
    await add.mutateAsync({ productId: editing.productId, bookingDetails: details });
    setEditing(null);
  }

  const editingKind = editing ? bookingKindOf(editing) : null;
  const list = items ?? [];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView
        contentContainerClassName="p-4 pb-32"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      >
        <View className="flex-row items-center gap-2">
          <ShoppingBasket size={22} color={colors.brand} />
          <Heading>Bucket list</Heading>
        </View>

        {isPending ? (
          <Card className="mt-6 gap-3 p-4">
            {[0, 1].map((i) => (
              <View key={i} className="flex-row items-center gap-3">
                <Skeleton className="h-14 w-14 rounded-lg" />
                <View className="flex-1 gap-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-20" />
                </View>
              </View>
            ))}
          </Card>
        ) : isError ? (
          <View className="mt-6">
            <EmptyState title="Couldn't load your bucket list" action={<Button title="Try again" variant="outline" className="w-40" onPress={() => refetch()} />} />
          </View>
        ) : list.length === 0 ? (
          <View className="mt-6">
            <EmptyState
              icon={ShoppingBasket}
              title="Nothing here yet"
              text="Go buy something from a shop and it'll show up here."
              action={<Button title="Browse shops" className="w-44" onPress={() => router.navigate('/(buyer)/home')} />}
            />
          </View>
        ) : (
          <View className="mt-5 gap-4">
            {summary.groups.map(([listingId, groupItems]) => (
              <Card key={listingId} className="p-4">
                <Pressable
                  onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listingId } })}
                  className="mb-3 flex-row items-center gap-1.5"
                >
                  <Store size={13} color={colors.brand} />
                  <Text className="font-body-semibold text-xs uppercase tracking-wide text-ink-muted" numberOfLines={1}>
                    {groupItems[0].product.listing.shopName || groupItems[0].product.listing.title}
                  </Text>
                </Pressable>
                <View className="gap-4">
                  {groupItems.map((item) => {
                    const kind = bookingKindOf(item);
                    const condition = conditionLabel(item.product.condition);
                    return (
                      <View key={item.id}>
                        <View className="flex-row items-start gap-3">
                          <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-lg border border-border bg-brand-soft">
                            {item.product.imageUrl ? (
                              <Photo uri={item.product.imageUrl} width={160} />
                            ) : item.product.isService ? (
                              <Wrench size={18} color={colors.brand} />
                            ) : (
                              <Package size={18} color={colors.brand} />
                            )}
                          </View>
                          <View className="min-w-0 flex-1">
                            <Text className="font-body-medium text-sm" numberOfLines={2}>
                              {item.product.name}
                            </Text>
                            {condition ? <Text className="font-body-semibold text-[10px] text-accent">{condition}</Text> : null}
                            <MutedText className="text-xs">{cartPriceText(item)}</MutedText>
                          </View>
                          <Pressable
                            onPress={() => remove.mutate(item.productId)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${item.product.name}`}
                            className="h-8 w-8 items-center justify-center"
                          >
                            <Trash2 size={16} color={colors['ink-muted']} />
                          </Pressable>
                        </View>
                        <View className="mt-2 flex-row items-center justify-end">
                          {kind ? (
                            <Pressable
                              onPress={() => setEditing(item)}
                              className="flex-row items-center gap-1 rounded-full border border-border px-3 py-1.5"
                              accessibilityRole="button"
                            >
                              <Pencil size={12} color={colors.ink} />
                              <Text className="font-body-semibold text-xs">{item.bookingDetails ? 'Edit details' : 'Add details'}</Text>
                            </Pressable>
                          ) : (
                            <View className="flex-row items-center gap-1.5 rounded-full border border-border px-1 py-1">
                              <Pressable
                                onPress={() => setQuantity.mutate({ productId: item.productId, quantity: item.quantity - 1 })}
                                accessibilityLabel="Decrease quantity"
                                className="h-7 w-7 items-center justify-center rounded-full"
                              >
                                <Minus size={14} color={colors['ink-muted']} />
                              </Pressable>
                              <Text className="w-6 text-center font-body-semibold text-sm">{item.quantity}</Text>
                              <Pressable
                                onPress={() => setQuantity.mutate({ productId: item.productId, quantity: item.quantity + 1 })}
                                accessibilityLabel="Increase quantity"
                                className="h-7 w-7 items-center justify-center rounded-full"
                              >
                                <Plus size={14} color={colors['ink-muted']} />
                              </Pressable>
                            </View>
                          )}
                        </View>
                        {kind ? (
                          item.bookingDetails ? (
                            <BookingSummary details={item.bookingDetails} className="mt-2" />
                          ) : (
                            <View className="mt-1.5 flex-row items-center gap-1">
                              <AlertTriangle size={12} color={colors.accent} />
                              <Text className="font-body-medium text-[11px] text-accent">Booking details missing — add them before you proceed.</Text>
                            </View>
                          )
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {list.length > 0 ? (
        <View className="absolute inset-x-0 bottom-0 flex-row items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
          <View>
            <MutedText className="text-xs">Total</MutedText>
            <Text className="font-display-extrabold text-xl">₹{summary.grandTotal.toFixed(2)}</Text>
          </View>
          <Button
            title={summary.missingBookingDetails ? 'Add booking details' : 'Proceed'}
            className="w-48"
            disabled={summary.missingBookingDetails || !!me?.isSuspended}
            onPress={() => setCheckoutOpen(true)}
          />
        </View>
      ) : null}

      {checkoutOpen ? (
        <CheckoutSheet
          visible
          summary={summary}
          onClose={() => setCheckoutOpen(false)}
          onDone={() => {
            setCheckoutOpen(false);
            router.navigate('/(buyer)/orders');
          }}
        />
      ) : null}

      {editing && editingKind === 'TRANSPORT' ? (
        <TransportBookingSheet
          visible
          productName={editing.product.name}
          transport={editing.product.transportDetails}
          initial={editing.bookingDetails}
          onClose={() => setEditing(null)}
          onSubmit={saveBooking}
        />
      ) : null}
      {editing && editingKind && editingKind !== 'TRANSPORT' ? (
        <BookingSheet
          visible
          kind={editingKind}
          productName={editing.product.name}
          initial={editing.bookingDetails}
          unitPrice={editing.product.priceType === 'FIXED' ? Number(editing.product.price) : null}
          priceUnit={effectivePriceUnit(editingKind, editing.product.priceUnit)}
          property={editing.product.propertyDetails}
          propertyType={getPropertyType(editing.product.listing.cloude?.slug, editing.product.listing.category?.slug)}
          rentSubject={getRentSubject(editing.product.listing.cloude?.slug, editing.product.listing.category?.slug)}
          onClose={() => setEditing(null)}
          onSubmit={saveBooking}
        />
      ) : null}
    </SafeAreaView>
  );
}

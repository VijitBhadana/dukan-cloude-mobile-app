// Add or edit a product / service / property / vehicle — the app's version of the website's
// ProductModal (frontend/components/shop-products-section.tsx), sending the same body.
// Doctors, medicines, courses and finance schemes still use the website's forms.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, MessageCircle, Package, Plus, Recycle, Sparkles, Tag, Wrench, type LucideIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, Skeleton, TopBar } from '@/components/browse/parts';
import { ChoiceChips, Field, onlyDigits, TextBox } from '@/components/forms/fields';
import { PhotoPicker } from '@/components/forms/photo-picker';
import { FormError } from '@/components/forms/sheet';
import { PropertyFields } from '@/components/shop/property-fields';
import { TransportFields } from '@/components/shop/transport-fields';
import { Button } from '@/components/ui/button';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { ListingDetail, Product } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import {
  PRICE_UNIT_HINTS,
  PRICE_UNIT_OPTIONS,
  effectivePriceUnit,
  getBookingKind,
  priceUnitLabel,
  priceUnitSuffix,
  type PriceUnit,
} from '@/lib/domain/booking-details';
import { ITEM_CONDITION_OPTIONS, canBeSecondHand, type ItemCondition } from '@/lib/domain/item-condition';
import {
  RENT_UNIT_OPTIONS,
  getPropertyType,
  missingPropertyFields,
  propertyFormListingFor,
  propertyPayload,
  toPropertyFormValues,
  type PropertyFormValues,
} from '@/lib/domain/property-details';
import { websiteOnlyProduct } from '@/lib/domain/product-view';
import { missingTransportFields, toTransportFormValues, transportPayload, type TransportFormValues } from '@/lib/domain/transport-details';
import { MY_SHOPS_KEY } from '@/lib/seller';
import { useTheme } from '@/lib/theme/theme-provider';

function ChoiceCard({ selected, onPress, icon: Icon, label }: { selected: boolean; onPress: () => void; icon: LucideIcon; label: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn('flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border px-3 py-3', selected ? 'border-brand bg-brand-soft' : 'border-border bg-bg')}
    >
      <Icon size={15} color={selected ? colors.brand : colors['ink-muted']} />
      <Text className={cn('text-[13px]', selected ? 'font-body-semibold text-brand' : 'font-body-medium text-ink-muted')}>{label}</Text>
    </Pressable>
  );
}

export default function ProductFormScreen() {
  const { listingId, productId } = useLocalSearchParams<{ listingId: string; productId?: string }>();
  const listing = useQuery({ queryKey: ['listing', listingId], queryFn: () => api.listings.byId(listingId), enabled: !!listingId });
  const product = productId ? listing.data?.products.find((p) => p.id === productId) : undefined;

  if (listing.isPending) {
    return (
      <View className="flex-1">
        <TopBar title={productId ? 'Edit' : 'Add'} />
        <View className="gap-3 p-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </View>
      </View>
    );
  }
  if (!listing.data || (productId && !product)) {
    return (
      <View className="flex-1">
        <TopBar title="Product" />
        <View className="p-4">
          <EmptyState title="This item isn't available" text="It may have been deleted. Go back and refresh your shop." />
        </View>
      </View>
    );
  }
  if (product && websiteOnlyProduct(product)) {
    return (
      <View className="flex-1">
        <TopBar title="Edit on the website" />
        <View className="p-4">
          <EmptyState title="Edit this on the website" text="Doctors, medicines, courses and finance schemes are edited on the website for now." />
        </View>
      </View>
    );
  }
  // Keyed so the form starts fresh for each product.
  return <ProductForm key={product?.id ?? 'new'} listing={listing.data} product={product} />;
}

function ProductForm({ listing, product }: { listing: ListingDetail; product?: Product }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const cloudeSlug = listing.cloude?.slug;
  const categorySlug = listing.category?.slug;
  const isEditing = !!product;
  const bookingKind = getBookingKind(cloudeSlug, categorySlug);
  const propertyType = getPropertyType(cloudeSlug, categorySlug);
  const isTransport = bookingKind === 'TRANSPORT';

  const [transportValues, setTransportValues] = useState<TransportFormValues>(() => toTransportFormValues(product?.transportDetails, categorySlug));
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [priceType, setPriceType] = useState<'FIXED' | 'CONTACT_FOR_PRICE'>(product?.priceType ?? 'FIXED');
  const [price, setPrice] = useState(product?.price != null ? String(Math.round(Number(product.price))) : '');
  const [isService, setIsService] = useState(product?.isService ?? false);
  const [condition, setCondition] = useState<ItemCondition>((product?.condition as ItemCondition) ?? 'NEW');
  const showCondition = canBeSecondHand(cloudeSlug, categorySlug, cloudeSlug === 'skill' && isService);
  const [priceUnit, setPriceUnit] = useState<PriceUnit | null>(bookingKind ? effectivePriceUnit(bookingKind, product?.priceUnit) : null);
  const [propertyValues, setPropertyValues] = useState<PropertyFormValues>(() => toPropertyFormValues(product?.propertyDetails));
  const [rentUnit, setRentUnit] = useState<PriceUnit>(() => {
    const options = propertyType ? RENT_UNIT_OPTIONS[propertyType] : [];
    return options.includes(product?.priceUnit as PriceUnit) ? (product!.priceUnit as PriceUnit) : (options[0] ?? 'PER_MONTH');
  });
  // A new photo (data URL); null = keep the current one, '' = removed.
  const [photo, setPhoto] = useState<string | null>(null);
  const shownPhoto = photo === null ? (product?.imageUrl ?? null) : photo || null;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const noun = propertyType ? 'property' : isTransport ? 'vehicle' : 'product';
  const listingFor = propertyType ? propertyFormListingFor(propertyType, propertyValues) : null;
  const missing = useMemo(
    () => (propertyType ? missingPropertyFields(propertyType, propertyValues) : isTransport ? missingTransportFields(transportValues) : []),
    [propertyType, propertyValues, isTransport, transportValues],
  );
  const hasPriceBox = !isTransport;
  const canSubmit = name.trim().length > 0 && (!hasPriceBox || priceType === 'CONTACT_FOR_PRICE' || price.trim().length > 0) && missing.length === 0;
  const priceLabel = propertyType
    ? listingFor === 'SALE'
      ? 'Sale price (₹)'
      : `Rent (₹ ${priceUnitSuffix('PROPERTY', rentUnit)})`
    : bookingKind === 'RENT'
      ? 'Rent (₹ / day)'
      : 'Price (₹)';

  async function submit() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      priceType,
      price: priceType === 'FIXED' ? Number(price) : undefined,
      ...(cloudeSlug === 'skill' ? { isService } : {}),
      ...(showCondition ? { condition } : {}),
      ...(propertyType
        ? { priceUnit: listingFor === 'SALE' ? 'FIXED' : rentUnit, propertyDetails: propertyPayload(propertyType, propertyValues) }
        : isTransport
          ? { transportDetails: transportPayload(transportValues) }
          : priceUnit
            ? { priceUnit }
            : {}),
      ...(photo ? { imageUrl: photo } : {}),
    };
    try {
      if (isEditing) await api.products.update(product!.id, body);
      else await api.products.create(listing.id, body);
      await qc.invalidateQueries({ queryKey: ['listing', listing.id] });
      void qc.invalidateQueries({ queryKey: MY_SHOPS_KEY });
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Could not ${isEditing ? 'update' : 'add'} this ${noun} — please try again.`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={isEditing ? `Edit ${noun}` : `Add a ${noun}`} subtitle={listing.shopName || listing.title} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-8" keyboardShouldPersistTaps="handled">
        <MutedText className="text-xs">
          {propertyType
            ? 'Fill in the details — buyers see them with the property.'
            : isTransport
              ? 'Buyers see the vehicle, delivery charge and hourly rate, and book it.'
              : "It'll show up in your shop's product list."}
        </MutedText>

        <Field label="Photo">
          <PhotoPicker value={shownPhoto} onChange={(v) => setPhoto(v ?? '')} />
        </Field>

        <Field label={propertyType ? 'Property title' : isTransport ? 'Vehicle / service name' : 'Product name'} required hint={`${name.length}/80`}>
          <TextBox
            value={name}
            onChangeText={(v) => setName(v.slice(0, 80))}
            placeholder={propertyType ? 'e.g. 2BHK Flat for Rent near Metro' : isTransport ? 'e.g. Tata Ace — Mandi Delivery' : 'e.g. Cotton Kurti — Blue'}
          />
        </Field>

        <Field label="Description">
          <TextBox
            multiline
            value={description}
            onChangeText={(v) => setDescription(v.slice(0, 2000))}
            placeholder={
              propertyType
                ? "Nearby places, house rules, what's included..."
                : isTransport
                  ? 'Routes you cover, timings, what you carry...'
                  : 'Size, material, availability...'
            }
          />
        </Field>

        {isTransport ? <TransportFields values={transportValues} onChange={setTransportValues} /> : null}
        {propertyType ? (
          <PropertyFields type={propertyType} values={propertyValues} onChange={setPropertyValues} rentUnit={rentUnit} onRentUnitChange={setRentUnit} />
        ) : null}

        {cloudeSlug === 'skill' ? (
          <Field
            label="What are you offering?"
            hint={
              isService
                ? 'On-site service (haircut, repair, tutoring...) — buyers only pick a time and pay online.'
                : 'A physical item — buyers can choose Takeaway or Delivery, and Cash on Delivery.'
            }
          >
            <View className="flex-row gap-2">
              <ChoiceCard selected={!isService} onPress={() => setIsService(false)} icon={Package} label="Physical product" />
              <ChoiceCard selected={isService} onPress={() => setIsService(true)} icon={Wrench} label="Service" />
            </View>
          </Field>
        ) : null}

        {showCondition ? (
          <Field label="Condition" hint={ITEM_CONDITION_OPTIONS.find((o) => o.value === condition)?.hint}>
            <View className="flex-row flex-wrap gap-2">
              {ITEM_CONDITION_OPTIONS.map((o) => (
                <ChoiceCard
                  key={o.value}
                  selected={condition === o.value}
                  onPress={() => setCondition(o.value)}
                  icon={o.value === 'NEW' ? Sparkles : o.value === 'USED' ? Recycle : Wrench}
                  label={o.label}
                />
              ))}
            </View>
          </Field>
        ) : null}

        {hasPriceBox ? (
          <Field label="Pricing">
            <View className="flex-row gap-2">
              <ChoiceCard selected={priceType === 'FIXED'} onPress={() => setPriceType('FIXED')} icon={Tag} label="Fixed price" />
              <ChoiceCard selected={priceType === 'CONTACT_FOR_PRICE'} onPress={() => setPriceType('CONTACT_FOR_PRICE')} icon={MessageCircle} label="Contact for price" />
            </View>
          </Field>
        ) : null}

        {hasPriceBox && priceType === 'FIXED' ? (
          <Field label={priceLabel} required hint={propertyType && listingFor === 'RENT' ? PRICE_UNIT_HINTS[rentUnit] : undefined}>
            <TextBox
              prefix="₹"
              value={price}
              onChangeText={(v) => setPrice(onlyDigits(v, 10))}
              placeholder={propertyType ? (listingFor === 'SALE' ? '4500000' : '18500') : '499'}
              keyboardType="number-pad"
            />
          </Field>
        ) : null}

        {!propertyType && !isTransport && bookingKind && priceUnit && priceType === 'FIXED' && PRICE_UNIT_OPTIONS[bookingKind].length > 1 ? (
          <Field label="Price is" hint={PRICE_UNIT_HINTS[priceUnit]}>
            <ChoiceChips options={PRICE_UNIT_OPTIONS[bookingKind]} value={priceUnit} onChange={(v) => v && setPriceUnit(v)} render={(u) => priceUnitLabel(bookingKind, u)} />
          </Field>
        ) : null}

        {missing.length > 0 ? (
          <MutedText className="text-[11px] leading-snug">
            Still needed: <Text className="font-body-medium text-[11px]">{missing.join(', ')}</Text>
          </MutedText>
        ) : null}
        <FormError message={error} />
      </ScrollView>

      <View className="flex-row gap-2 border-t border-border bg-surface px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button title="Cancel" variant="outline" className="flex-1" onPress={() => router.back()} disabled={submitting} />
        <Button
          title={isEditing ? 'Save changes' : `Add ${noun}`}
          className="flex-[2]"
          loading={submitting}
          disabled={!canSubmit}
          icon={isEditing ? <Check size={16} color={colors['brand-ink']} /> : <Plus size={16} color={colors['brand-ink']} />}
          onPress={submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

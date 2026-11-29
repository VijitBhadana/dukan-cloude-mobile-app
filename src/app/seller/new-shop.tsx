// Opening a shop — the app's version of the website's /post-ad (shops; job posts come with
// Phase 4): category → details → photo (+ the licence some Cloudes need) → location → review.

import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Briefcase, Check, ChevronLeft, ChevronRight, CircleCheck, ExternalLink, LocateFixed, MapPin, Package } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NamedIcon } from '@/components/browse/icon';
import { OsmMap, type LatLng } from '@/components/browse/osm-map';
import { Photo } from '@/components/browse/photo';
import { TopBar } from '@/components/browse/parts';
import { Field, onlyDigits, TextBox } from '@/components/forms/fields';
import { PhotoPicker } from '@/components/forms/photo-picker';
import { FormError, InfoNote } from '@/components/forms/sheet';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { useAuth } from '@/lib/auth/store';
import { cn } from '@/lib/cn';
import { categoryIcon, useCatalogue } from '@/lib/domain/catalogue';
import { FALLBACK_LISTING_IMAGE } from '@/lib/domain/cloude-styles';
import { CERTIFICATE_PHOTO, shopCertificateFor } from '@/lib/domain/shop-certificate';
import { shortCloudeName } from '@/lib/format';
import { currentCoords, locationAt } from '@/lib/location/geo';
import { MY_SHOPS_KEY } from '@/lib/seller';
import { openWebsite } from '@/lib/share';
import { SITE_URL } from '@/lib/config';
import { useTheme } from '@/lib/theme/theme-provider';

const STEPS = ['Category', 'Details', 'Photos', 'Location', 'Review'] as const;

export default function NewShop() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const catalogue = useCatalogue();

  const [step, setStep] = useState(0);
  const [cloudeSlug, setCloudeSlug] = useState<string | null>(null);
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [shopName, setShopName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [certificate, setCertificate] = useState<string | null>(null);
  const [certificateNumber, setCertificateNumber] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [area, setArea] = useState<string | null>(null);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [mapStart, setMapStart] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const cloude = catalogue.find((c) => c.slug === cloudeSlug);
  const category = cloude?.categories.find((c) => c.slug === categorySlug);
  const requirement = shopCertificateFor(cloude?.slug, category?.slug, category?.name);
  const isJobBoard = !!cloude?.jobBoard;
  const stockImage = useMemo(() => {
    const group = cloude?.groups?.find((g) => g.items.some((it) => it.slug === categorySlug)) ?? cloude?.groups?.[0];
    return group?.image ?? FALLBACK_LISTING_IMAGE;
  }, [cloude, categorySlug]);

  const canProceed = [
    !!categorySlug && !isJobBoard,
    title.trim().length > 0 && description.trim().length > 0,
    !requirement || !!certificate,
    city.trim().length > 0 && addressLine.trim().length > 0,
    true,
  ][step];
  const blockedHint = [
    isJobBoard ? 'Job posts come to the app later' : 'Pick a category to continue',
    'Fill in the shop title and description',
    requirement ? `Upload your ${requirement.title} to continue` : '',
    !city.trim() ? 'Enter your city to continue' : 'Enter your area / street to continue',
    '',
  ][step];

  async function detectMyLocation() {
    setLocating(true);
    setLocationError(null);
    try {
      const c = await currentCoords();
      setMapStart({ ...c });
      setPin(c);
      await fillFrom(c);
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not detect your location — enter it manually.');
    } finally {
      setLocating(false);
    }
  }

  async function fillFrom(c: LatLng) {
    try {
      const place = await locationAt(c.lat, c.lng);
      setCity(place.city);
      if (place.pincode) setPincode(place.pincode);
      setArea(place.area ?? null);
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not work out your city — type it instead.');
    }
  }

  async function publish() {
    if (!cloude || !category || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const remote = await api.cloudes.bySlug(cloude.slug);
      const remoteCategory = remote?.categories?.find((c) => c.slug === category.slug);
      if (!remote?.id || !remoteCategory?.id) throw new Error("This category couldn't be found on the server — go back and pick it again.");
      if (requirement && !certificate) throw new Error(`Please upload your ${requirement.title} (Photos step).`);
      const created = await api.listings.create({
        cloudeId: remote.id,
        categoryId: remoteCategory.id,
        title: title.trim(),
        description: description.trim(),
        shopName: shopName.trim() || undefined,
        priceType: 'CONTACT_FOR_PRICE',
        city: city.trim(),
        pincode: pincode.trim() || undefined,
        addressLine: addressLine.trim() || undefined,
        landmark: landmark.trim() || undefined,
        ...(pin ? { latitude: Math.round(pin.lat * 1e6) / 1e6, longitude: Math.round(pin.lng * 1e6) / 1e6 } : {}),
        images: [photo ?? stockImage],
        ...(requirement && certificate ? { certificate: { image: certificate, number: certificateNumber.trim() || undefined } } : {}),
      });
      await qc.invalidateQueries({ queryKey: MY_SHOPS_KEY });
      setCreatedId(created.id);
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Could not publish your shop — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (user?.role !== 'SELLER') {
    return (
      <View className="flex-1">
        <TopBar title="Open a shop" />
        <View className="p-4">
          <MutedText>Shops are opened from a seller account.</MutedText>
        </View>
      </View>
    );
  }

  if (createdId) {
    return (
      <View className="flex-1">
        <TopBar title="Shop is live" />
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15">
            <CircleCheck size={34} color="#10B981" />
          </View>
          <Heading className="text-center">Your shop is live!</Heading>
          <MutedText className="text-center">
            {`"${title.trim()}" is published under ${cloude?.name} → ${category?.name}${shopName.trim() ? ` as ${shopName.trim()}` : ''}. Now add your products so buyers can order.`}
          </MutedText>
          <Button
            className="mt-3"
            title="Add products"
            icon={<Package size={17} color={colors['brand-ink']} />}
            onPress={() => router.replace({ pathname: '/seller/manage/[id]', params: { id: createdId } })}
          />
          <Button title="View my shop" variant="outline" onPress={() => router.replace({ pathname: '/listing/[id]', params: { id: createdId } })} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title="Open a shop" subtitle={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`} />
      {/* Progress */}
      <View className="flex-row gap-1.5 px-4 pt-3">
        {STEPS.map((s, i) => (
          <View key={s} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-brand' : 'bg-border')} />
        ))}
      </View>

      <ScrollView contentContainerClassName="gap-4 p-4 pb-8" keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <>
            <Text className="font-display text-lg">Which Cloude is your business in?</Text>
            <View className="flex-row flex-wrap gap-2">
              {catalogue.map((c) => {
                const active = c.slug === cloudeSlug;
                return (
                  <Pressable
                    key={c.slug}
                    onPress={() => {
                      setCloudeSlug(c.slug);
                      setCategorySlug(null);
                      setCertificate(null);
                    }}
                    className={cn('w-[48%] flex-row items-center gap-2 rounded-xl border p-3', active ? 'border-brand bg-brand-soft' : 'border-border bg-surface')}
                  >
                    <NamedIcon name={c.icon} size={18} color={active ? colors.brand : colors['ink-muted']} />
                    <Text className={cn('flex-1 text-[13px]', active ? 'font-body-semibold text-brand' : 'font-body-medium')} numberOfLines={2}>
                      {shortCloudeName(c.name)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {cloude && isJobBoard ? (
              <Card className="gap-3 p-4">
                <View className="flex-row items-center gap-2">
                  <Briefcase size={18} color={colors.brand} />
                  <Text className="font-body-semibold text-[15px]">Posting jobs</Text>
                </View>
                <MutedText>Job posts and applicants come to the app in a later update. You can post a job on the website now.</MutedText>
                <Button title="Post a job on dukancloude.com" variant="outline" icon={<ExternalLink size={16} color={colors.ink} />} onPress={() => openWebsite(`${SITE_URL}/post-ad?cloude=${cloude.slug}`)} />
              </Card>
            ) : null}

            {cloude && !isJobBoard ? (
              <>
                <Text className="mt-2 font-display text-base">What are you posting in {shortCloudeName(cloude.name)}?</Text>
                <View className="flex-row flex-wrap gap-2">
                  {cloude.categories.map((c) => {
                    const active = c.slug === categorySlug;
                    return (
                      <Pressable
                        key={c.slug}
                        onPress={() => {
                          setCategorySlug(c.slug);
                          setCertificate(null);
                          setCertificateNumber('');
                        }}
                        className={cn('max-w-full flex-row items-center gap-1.5 rounded-full border px-3 py-2', active ? 'border-brand bg-brand' : 'border-border bg-surface')}
                      >
                        <NamedIcon name={categoryIcon(cloude, c.slug)} size={13} color={active ? colors['brand-ink'] : colors.brand} />
                        <Text className={cn('shrink text-xs', active ? 'font-body-semibold text-brand-ink' : 'font-body-medium')}>{c.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {cloude.jobPosts ? <InfoNote>Hiring for your agency? Job posts come to the app in a later update — post them on the website meanwhile.</InfoNote> : null}
              </>
            ) : null}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Field label="Shop name" hint="Optional — the name on your board, e.g. Sharma General Store">
              <TextBox value={shopName} onChangeText={(v) => setShopName(v.slice(0, 80))} placeholder="Your shop / business name" />
            </Field>
            <Field label="Title" required hint={`${title.length}/70 — what you sell or offer, in a few words`}>
              <TextBox value={title} onChangeText={(v) => setTitle(v.slice(0, 70))} placeholder={`e.g. ${category?.name ?? 'Grocery'} shop near the bus stand`} />
            </Field>
            <Field label="Description" required hint="Timings, what you offer, delivery area, experience…">
              <TextBox multiline value={description} onChangeText={(v) => setDescription(v.slice(0, 4096))} placeholder="Tell buyers about your shop" style={{ minHeight: 120 }} />
            </Field>
          </>
        ) : null}

        {step === 2 ? (
          <>
            {requirement ? (
              <Card className="gap-3 p-4">
                <Text className="font-body-semibold text-[15px]">
                  {requirement.title} <Text className="font-body-semibold text-accent">*</Text>
                </Text>
                <MutedText className="text-xs leading-snug">{requirement.hint}</MutedText>
                <PhotoPicker
                  value={certificate}
                  onChange={setCertificate}
                  title="Upload the certificate"
                  hint="A clear photo — every detail readable"
                  maxWidth={CERTIFICATE_PHOTO.maxWidth}
                  quality={CERTIFICATE_PHOTO.quality}
                />
                <Field label={requirement.numberLabel} hint="Optional">
                  <TextBox value={certificateNumber} onChangeText={(v) => setCertificateNumber(v.slice(0, 40))} placeholder={requirement.numberPlaceholder} autoCapitalize="characters" />
                </Field>
              </Card>
            ) : null}
            <Field label="Shop photo" hint="Optional — without one we show a photo of your category.">
              <PhotoPicker value={photo} onChange={setPhoto} title="Upload a shop photo" hint="Your board, counter or best products" />
            </Field>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Button title="Use my current location" variant="outline" loading={locating} icon={<LocateFixed size={17} color={colors.ink} />} onPress={detectMyLocation} />
            {locationError ? <Text className="text-xs text-accent">{locationError}</Text> : null}
            {mapStart ? (
              <View className="overflow-hidden rounded-2xl border border-border">
                <OsmMap markers={[]} center={mapStart} zoom={17} onCenterChange={setPin} height={240} />
                <View className="flex-row items-center gap-2 p-3">
                  <MapPin size={14} color={colors.brand} />
                  <MutedText className="flex-1 text-xs">
                    {"Move the map so the pin sits on your shop — buyers' distance is measured from here."}
                  </MutedText>
                  {pin ? (
                    <Pressable onPress={() => fillFrom(pin)} className="rounded-full bg-brand-soft px-3 py-1.5">
                      <Text className="font-body-semibold text-[11px] text-brand">Update address</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : (
              <MutedText className="text-xs">Using your location also pins your shop on the map, so buyers nearby see how far it is.</MutedText>
            )}
            {area ? <InfoNote icon={MapPin}>Detected area: {area}</InfoNote> : null}
            <View className="flex-row gap-3">
              <Field label="City" required>
                <TextBox value={city} onChangeText={(v) => setCity(v.slice(0, 60))} placeholder="e.g. Meerut" />
              </Field>
              <Field label="Pincode">
                <TextBox value={pincode} onChangeText={(v) => setPincode(onlyDigits(v, 6))} placeholder="250001" keyboardType="number-pad" />
              </Field>
            </View>
            <Field label="Area / block / street" required>
              <TextBox value={addressLine} onChangeText={(v) => setAddressLine(v.slice(0, 200))} placeholder="e.g. Shop 12, Sadar Bazaar" />
            </Field>
            <Field label="Landmark">
              <TextBox value={landmark} onChangeText={(v) => setLandmark(v.slice(0, 120))} placeholder="e.g. Opposite the bus stand" />
            </Field>
          </>
        ) : null}

        {step === 4 ? (
          <Card className="overflow-hidden">
            <View className="h-36">
              <Photo uri={photo ?? stockImage} width={800} shade="bottom" />
            </View>
            <View className="gap-1 p-4">
              <Text className="font-display text-lg">{shopName.trim() || title.trim()}</Text>
              {shopName.trim() ? <MutedText>{title.trim()}</MutedText> : null}
              <View className="mt-3 overflow-hidden rounded-xl border border-border">
                {[
                  ['Cloude', cloude?.name ?? ''],
                  ['Category', category?.name ?? ''],
                  ['City', [city, pincode].filter(Boolean).join(' · ')],
                  ['Address', [addressLine, landmark].filter((s) => s.trim()).join(', ')],
                  ['Map pin', pin ? 'Set' : 'Not set (optional)'],
                  ...(requirement ? [[requirement.title, certificate ? 'Uploaded' : 'Missing — go back to Photos']] : []),
                ].map(([label, value], i) => (
                  <View key={label} className={cn('flex-row gap-3 px-3.5 py-2.5', i % 2 === 1 && 'bg-surface-hover/60')}>
                    <MutedText className="w-[38%] text-[13px]">{label}</MutedText>
                    <Text className="flex-1 font-body-medium text-[13px]">{value}</Text>
                  </View>
                ))}
              </View>
              <MutedText className="mt-3 text-xs">{description.trim()}</MutedText>
            </View>
          </Card>
        ) : null}

        <FormError message={error} />
      </ScrollView>

      <View className="flex-row items-center gap-2 border-t border-border bg-surface px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button
          title="Back"
          variant="outline"
          className="flex-1"
          disabled={step === 0 || submitting}
          icon={<ChevronLeft size={16} color={colors.ink} />}
          onPress={() => setStep((s) => Math.max(0, s - 1))}
        />
        {step < STEPS.length - 1 ? (
          <Button
            title="Continue"
            className="flex-[2]"
            disabled={!canProceed}
            icon={<ChevronRight size={16} color={colors['brand-ink']} />}
            onPress={() => setStep((s) => s + 1)}
          />
        ) : (
          <Button title="Publish shop" className="flex-[2]" loading={submitting} icon={<Check size={16} color={colors['brand-ink']} />} onPress={publish} />
        )}
      </View>
      {!canProceed && blockedHint ? (
        <MutedText className="absolute bottom-24 self-center rounded-full bg-surface px-3 py-1 text-[11px]">{blockedHint}</MutedText>
      ) : null}
      {submitting ? (
        <View className="absolute inset-0 items-center justify-center bg-black/20">
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}


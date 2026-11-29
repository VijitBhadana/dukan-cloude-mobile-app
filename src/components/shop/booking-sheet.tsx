// What a buyer fills in before a booking / rental / property item goes into the cart — the
// app's version of the website's BookingDetailsModal (frontend/components/booking-details.tsx),
// with the same fields, checks and live total.

import { BedDouble, Car, Check, Heart, Home, ImageUp, KeyRound, PartyPopper, Plane, Truck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Button } from '@/components/ui/button';
import { askPhotoSource } from '@/components/ui/photo-field';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import {
  BOOKING_TITLES,
  DELIVERY_VEHICLES,
  GOODS_VEHICLES,
  PASSENGER_VEHICLES,
  PAYMENT_PLANS,
  RENT_DOCUMENT_KEYS,
  RENT_DOCUMENT_LABELS,
  RENT_DURATION_KEY,
  RESIDENTIAL_TYPES,
  TENANT_TYPES,
  bookingDocuments,
  bookingPriceLine,
  daysBetween,
  effectivePriceUnit,
  formatRupees,
  isPassengerVehicle,
  priceUnitSuffix,
  type BookingDetails,
  type BookingDocument,
  type BookingKind,
  type PriceUnit,
  type PropertyType,
  type RentSubject,
} from '@/lib/domain/booking-details';
import { listingForOf, rentUnitWord, type PropertyDetails } from '@/lib/domain/property-details';
import { pickPhoto, PhotoPermissionError } from '@/lib/image';
import { useTheme } from '@/lib/theme/theme-provider';
import { ChoiceChips, DateTimeField, Field, onlyDigits, TextBox, todayIso } from '../forms/fields';
import { FormError, Sheet } from '../forms/sheet';

const KIND_ICONS: Record<BookingKind, LucideIcon> = {
  STAY: BedDouble,
  EVENT: PartyPopper,
  VEHICLE: Car,
  GOODS: Truck,
  TOUR: Plane,
  WEDDING: Heart,
  PROPERTY: Home,
  TRANSPORT: Truck,
  RENT: KeyRound,
};

const PROPERTY_SALE_HINT = 'Tell the owner how to reach you and when you would like to visit the property.';

const KIND_HINTS: Record<BookingKind, string> = {
  STAY: 'Tell the hotel when you arrive, how long you stay and what rooms you need.',
  EVENT: 'Tell the venue when your event is, for how long and how many people are coming.',
  VEHICLE: 'Tell the operator which vehicle you need and where you are going.',
  GOODS: 'Tell the provider what you are sending, how much of it and where it goes.',
  TOUR: 'Tell the tour operator when you want to go, for how long and your budget.',
  WEDDING: 'Tell the seller from which date you need it, for how many days and how many guests are coming.',
  PROPERTY: 'Tell the owner when you want to move in, for how long, and who will use the place.',
  TRANSPORT: 'Tell the transporter from where to where, what goods and when.',
  RENT: 'Tell the owner from when to when you need it — the rent is charged per day.',
};

const RENT_SUBJECT_HINTS: Record<RentSubject, string> = {
  VEHICLE: 'A vehicle is handed over against ID, so upload a photo of your driving licence and Aadhaar card.',
  PLACE: 'Tell the owner how many people the place is for.',
  ITEM: '',
};

const NUMERIC_KEYS = new Set(['nights', 'rooms', 'guests', 'durationHours', 'passengers', 'days', 'travellers', 'budget', 'months', 'years', 'occupants']);
const OPTIONAL_KEYS = ['startTime', 'notes', 'tenantType', 'visitDate', 'paymentPlan'];

type Values = Record<string, string>;
type PropertyAsk = { forSale: boolean; durationKey: string; residential: boolean; rentSubject: RentSubject };

function requiredKeys(kind: BookingKind, v: Values, p: PropertyAsk): string[] {
  switch (kind) {
    case 'STAY':
      return ['checkIn', 'nights', 'rooms', 'guests', 'bedType'];
    case 'EVENT':
      return ['eventDate', 'durationHours', 'guests'];
    case 'VEHICLE':
      return ['vehicleType', 'pickup', 'drop', 'startDate', ...(isPassengerVehicle(v.vehicleType) ? ['passengers', 'endDate'] : ['goodsDescription', 'goodsQuantity'])];
    case 'GOODS':
      return ['vehicleType', 'goodsDescription', 'goodsQuantity', 'pickup', 'drop', 'startDate'];
    case 'TOUR':
      return ['startDate', 'days', 'travellers', 'budget'];
    case 'WEDDING':
      return ['startDate', 'days', 'guests'];
    case 'PROPERTY':
      if (p.forSale) return ['phone'];
      return ['startDate', p.durationKey, p.residential ? 'occupants' : 'purpose', 'phone'];
    case 'TRANSPORT':
      return []; // TransportBookingSheet handles these.
    case 'RENT':
      return ['startDate', 'endDate', ...(p.rentSubject === 'PLACE' ? ['occupants'] : [])];
  }
}

export function BookingSheet({
  visible,
  kind,
  productName,
  initial,
  unitPrice,
  priceUnit: priceUnitProp,
  property,
  propertyType,
  rentSubject,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  kind: BookingKind;
  productName: string;
  initial?: BookingDetails | null;
  /** Fixed price — shows a live total. Omit for "contact for price". */
  unitPrice?: number | null;
  priceUnit?: PriceUnit;
  property?: PropertyDetails | null;
  propertyType?: PropertyType | null;
  rentSubject?: RentSubject | null;
  onClose: () => void;
  onSubmit: (details: BookingDetails) => Promise<void>;
}) {
  const { colors } = useTheme();
  const priceUnit = priceUnitProp ?? effectivePriceUnit(kind);
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(
      Object.entries(initial ?? {})
        .filter(([k, v]) => k !== 'kind' && v != null && typeof v !== 'object')
        .map(([k, v]) => [k, String(v)]),
    ),
  );
  const [docs, setDocs] = useState<Record<string, BookingDocument>>(() =>
    Object.fromEntries(bookingDocuments(initial).map(({ key, doc }) => [key, doc])),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = todayIso();

  const set = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  const isProperty = kind === 'PROPERTY';
  const forSale = isProperty && listingForOf(property) === 'SALE';
  const durationKey = RENT_DURATION_KEY[priceUnit] ?? 'months';
  const durationWord = rentUnitWord(priceUnit);
  const minDuration = Number(property?.minDuration) || 1;
  const residential = RESIDENTIAL_TYPES.includes((propertyType ?? property?.type) as PropertyType);
  const availableFrom = typeof property?.availableFrom === 'string' ? property.availableFrom : '';
  const deposit = isProperty && !forSale ? Number(property?.deposit) || 0 : 0;

  const isRent = kind === 'RENT';
  const subject: RentSubject = rentSubject ?? 'ITEM';
  const rentDocsNeeded = isRent && subject === 'VEHICLE';
  const missingDocs = rentDocsNeeded ? RENT_DOCUMENT_KEYS.filter((key) => !docs[key]) : [];

  const required = requiredKeys(kind, values, { forSale, durationKey, residential, rentSubject: subject });
  const passengerTrip = kind === 'VEHICLE' && isPassengerVehicle(values.vehicleType);
  const dateRange = passengerTrip || isRent;
  const datesInOrder = !dateRange || !values.startDate || !values.endDate || values.endDate >= values.startDate;
  const propertyProblem = !isProperty
    ? null
    : values.phone && !/^[6-9]\d{9}$/.test(values.phone)
      ? 'Enter a valid 10-digit mobile number.'
      : !forSale && values[durationKey] && Number(values[durationKey]) < minDuration
        ? `The owner rents this out for at least ${minDuration} ${durationWord}s.`
        : !forSale && availableFrom && values.startDate && values.startDate < availableFrom
          ? 'The move-in date is before the property is available.'
          : null;
  const canSubmit =
    datesInOrder &&
    !propertyProblem &&
    missingDocs.length === 0 &&
    required.every((key) => (NUMERIC_KEYS.has(key) ? Number(values[key]) > 0 : Boolean(values[key]?.trim())));

  // Live total — same maths the backend uses at checkout.
  const preview: Record<string, unknown> = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, NUMERIC_KEYS.has(k) ? Number(v) : v]));
  if (dateRange && values.startDate && values.endDate && datesInOrder) preview.days = daysBetween(values.startDate, values.endDate);

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    const details: BookingDetails = { kind };
    for (const key of [...required, ...OPTIONAL_KEYS]) {
      const value = values[key]?.trim();
      if (value) details[key] = NUMERIC_KEYS.has(key) ? Number(value) : value;
    }
    if (rentDocsNeeded) for (const key of RENT_DOCUMENT_KEYS) details[key] = docs[key];
    try {
      await onSubmit(details);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your booking details — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function pickDocument(key: string, label: string) {
    const source = await askPhotoSource(label);
    if (!source) return;
    try {
      const dataUrl = await pickPhoto(source, { maxWidth: 1400, quality: 0.8 });
      if (dataUrl) setDocs((prev) => ({ ...prev, [key]: { fileName: `${key}.jpg`, dataUrl } }));
    } catch (e) {
      Alert.alert('Photo', e instanceof PhotoPermissionError || e instanceof Error ? e.message : 'Could not read that photo — try another one.');
    }
  }

  const num = (key: string, placeholder: string) => (
    <TextBox value={values[key] ?? ''} onChangeText={(v) => set(key, onlyDigits(v))} placeholder={placeholder} keyboardType="number-pad" />
  );
  const text = (key: string, placeholder: string) => (
    <TextBox value={values[key] ?? ''} onChangeText={(v) => set(key, v.slice(0, 300))} placeholder={placeholder} />
  );
  const date = (key: string, min = today) => <DateTimeField value={values[key]} onChange={(v) => set(key, v)} min={min} />;
  const phone = (
    <TextBox value={values.phone ?? ''} onChangeText={(v) => set('phone', onlyDigits(v, 10))} placeholder="10-digit mobile number" keyboardType="phone-pad" />
  );
  const rangeNote = (label: string) =>
    values.startDate && values.endDate ? (
      <Text className={`font-body-medium text-xs ${datesInOrder ? 'text-brand' : 'text-accent'}`}>
        {datesInOrder ? `${label} ${daysBetween(values.startDate, values.endDate)} day(s)` : 'The end date must be on or after the start date.'}
      </Text>
    ) : null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      icon={KIND_ICONS[kind]}
      title={forSale ? 'Purchase enquiry' : BOOKING_TITLES[kind]}
      subtitle={productName}
      dismissable={!submitting}
      footer={
        <>
          <Button title="Cancel" variant="outline" className="flex-1" onPress={onClose} disabled={submitting} />
          <Button
            title={initial ? 'Save details' : 'Add to bucket list'}
            className="flex-[2]"
            loading={submitting}
            disabled={!canSubmit}
            icon={<Check size={16} color={colors['brand-ink']} />}
            onPress={handleSubmit}
          />
        </>
      }
    >
      <MutedText className="text-xs leading-snug">
        {forSale ? PROPERTY_SALE_HINT : KIND_HINTS[kind]}
        {isRent && RENT_SUBJECT_HINTS[subject] ? ` ${RENT_SUBJECT_HINTS[subject]}` : ''}
      </MutedText>

      {kind === 'STAY' ? (
        <>
          <Field label="Check-in date" required>{date('checkIn')}</Field>
          <View className="flex-row gap-3">
            <Field label="Nights" required>{num('nights', 'e.g. 2')}</Field>
            <Field label="Rooms" required>{num('rooms', 'e.g. 1')}</Field>
          </View>
          <Field label="Number of guests" required>{num('guests', 'e.g. 2')}</Field>
          <Field label="Bed type" required>
            <ChoiceChips wide options={['SINGLE', 'DOUBLE'] as const} value={values.bedType as 'SINGLE' | 'DOUBLE'} onChange={(v) => set('bedType', v)} render={(o) => (o === 'SINGLE' ? 'Single bed' : 'Double bed')} />
          </Field>
        </>
      ) : null}

      {kind === 'EVENT' ? (
        <>
          <Field label="Event date" required>{date('eventDate')}</Field>
          <Field label="Start time">
            <DateTimeField mode="time" value={values.startTime} onChange={(v) => set('startTime', v)} clearable />
          </Field>
          <View className="flex-row gap-3">
            <Field label="For how many hours?" required>{num('durationHours', 'e.g. 4')}</Field>
            <Field label="How many people?" required>{num('guests', 'e.g. 50')}</Field>
          </View>
        </>
      ) : null}

      {kind === 'VEHICLE' ? (
        <>
          <Field label="Which vehicle do you need?" required>
            <ChoiceChips options={[...PASSENGER_VEHICLES, ...GOODS_VEHICLES]} value={values.vehicleType} onChange={(v) => set('vehicleType', v)} />
          </Field>
          <Field label="Pickup location" required>{text('pickup', 'Where to pick up from')}</Field>
          <Field label="Drop location" required>{text('drop', 'Where to go')}</Field>
          {values.vehicleType && passengerTrip ? (
            <>
              <Field label="How many people?" required>{num('passengers', 'e.g. 4')}</Field>
              <Field label="From date" required>{date('startDate')}</Field>
              <Field label="To date" required>{date('endDate', values.startDate || today)}</Field>
              {rangeNote('Booking for')}
            </>
          ) : null}
          {values.vehicleType && !passengerTrip ? (
            <>
              <Field label="What goods?" required>{text('goodsDescription', 'e.g. Furniture, cement bags')}</Field>
              <Field label="How much goods?" required>{text('goodsQuantity', 'e.g. 20 bags / approx. 500 kg / 1BHK')}</Field>
              <Field label="Date needed" required>{date('startDate')}</Field>
            </>
          ) : null}
        </>
      ) : null}

      {kind === 'GOODS' ? (
        <>
          <Field label="Which vehicle do you need?" required>
            <ChoiceChips options={DELIVERY_VEHICLES} value={values.vehicleType} onChange={(v) => set('vehicleType', v)} />
          </Field>
          <Field label="What goods?" required>{text('goodsDescription', 'e.g. Documents, parcel, household items')}</Field>
          <Field label="How much goods?" required>{text('goodsQuantity', 'e.g. 2 boxes / approx. 10 kg')}</Field>
          <Field label="Pickup address" required>{text('pickup', 'Where to pick up from')}</Field>
          <Field label="Delivery address" required>{text('drop', 'Where it should reach')}</Field>
          <Field label="Pickup date" required>{date('startDate')}</Field>
        </>
      ) : null}

      {kind === 'TOUR' ? (
        <>
          <Field label="Tour start date" required>{date('startDate')}</Field>
          <View className="flex-row gap-3">
            <Field label="Number of days" required>{num('days', 'e.g. 5')}</Field>
            <Field label="How many people?" required>{num('travellers', 'e.g. 4')}</Field>
          </View>
          <Field label="Your budget" required>
            <TextBox prefix="₹" value={values.budget ?? ''} onChangeText={(v) => set('budget', onlyDigits(v))} placeholder="25000" keyboardType="number-pad" />
          </Field>
        </>
      ) : null}

      {kind === 'WEDDING' ? (
        <>
          <Field label="Booking from date" required>{date('startDate')}</Field>
          <View className="flex-row gap-3">
            <Field label="For how many days?" required>{num('days', 'e.g. 2')}</Field>
            <Field label="How many guests?" required>{num('guests', 'e.g. 300')}</Field>
          </View>
        </>
      ) : null}

      {isRent ? (
        <>
          <Field label="Rent from" required>{date('startDate')}</Field>
          <Field label="Until" required>{date('endDate', values.startDate || today)}</Field>
          {rangeNote('Renting for')}
          {subject === 'PLACE' ? <Field label="How many people is it for?" required>{num('occupants', 'e.g. 4')}</Field> : null}
          {rentDocsNeeded ? (
            <View className="gap-2">
              <Text className="font-body-semibold text-xs">
                Your documents <Text className="font-body-semibold text-xs text-accent">*</Text>
              </Text>
              {RENT_DOCUMENT_KEYS.map((key) => {
                const doc = docs[key];
                return (
                  <View key={key} className={`flex-row items-center gap-3 rounded-xl border p-2.5 ${doc ? 'border-border' : 'border-dashed border-border'}`}>
                    {doc ? (
                      <Image source={{ uri: doc.dataUrl }} style={{ width: 64, height: 48, borderRadius: 8 }} contentFit="cover" />
                    ) : (
                      <View className="h-12 w-16 items-center justify-center rounded-lg bg-brand-soft">
                        <ImageUp size={16} color={colors.brand} />
                      </View>
                    )}
                    <View className="min-w-0 flex-1">
                      <Text className="font-body-semibold text-xs">{RENT_DOCUMENT_LABELS[key]}</Text>
                      <MutedText className="text-[11px]">{doc ? 'Photo added' : 'Photo of the original'}</MutedText>
                    </View>
                    <Pressable
                      onPress={() =>
                        doc
                          ? setDocs((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            })
                          : pickDocument(key, RENT_DOCUMENT_LABELS[key])
                      }
                      className="rounded-full border border-border px-3 py-1.5"
                    >
                      <Text className="font-body-semibold text-[11px]">{doc ? 'Remove' : 'Upload'}</Text>
                    </Pressable>
                  </View>
                );
              })}
              <MutedText className="text-[11px] leading-snug">Only the owner of this listing can see these photos, and only for this rental.</MutedText>
            </View>
          ) : null}
        </>
      ) : null}

      {isProperty && !forSale ? (
        <>
          <Field label="Move-in date" required>{date('startDate', availableFrom > today ? availableFrom : today)}</Field>
          <Field label={`For how many ${durationWord}s?`} required>
            {num(durationKey, minDuration > 1 ? `Min. ${minDuration}` : durationWord === 'month' ? 'e.g. 11' : durationWord === 'day' ? 'e.g. 3' : 'e.g. 1')}
          </Field>
          {residential ? (
            <>
              <Field label="How many people will stay?" required>{num('occupants', 'e.g. 2')}</Field>
              <Field label="Who will stay?">
                <ChoiceChips clearable options={TENANT_TYPES} value={values.tenantType} onChange={(v) => set('tenantType', v)} />
              </Field>
            </>
          ) : (
            <Field label="What will you use it for?" required>{text('purpose', 'e.g. Grocery shop, office for 10 people, storage')}</Field>
          )}
          <Field label="Your mobile number" required>{phone}</Field>
        </>
      ) : null}

      {forSale ? (
        <>
          <Field label="Your mobile number" required>{phone}</Field>
          <Field label="When would you like to visit?">
            <DateTimeField value={values.visitDate} onChange={(v) => set('visitDate', v)} min={today} clearable />
          </Field>
          <Field label="How will you pay?">
            <ChoiceChips clearable options={PAYMENT_PLANS} value={values.paymentPlan} onChange={(v) => set('paymentPlan', v)} />
          </Field>
        </>
      ) : null}

      {propertyProblem ? <Text className="font-body-medium text-xs text-accent">{propertyProblem}</Text> : null}

      <Field label="Anything else? (optional)">
        <TextBox multiline value={values.notes ?? ''} onChangeText={(v) => set('notes', v.slice(0, 500))} placeholder="Special requests for the seller" />
      </Field>

      {unitPrice ? (
        <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand-soft/50 px-3.5 py-2.5">
          <MutedText className="text-xs">{forSale ? 'Sale price' : canSubmit ? 'Estimated total' : 'Price'}</MutedText>
          <Text className="font-body-semibold text-xs text-brand">
            {canSubmit ? bookingPriceLine(unitPrice, priceUnit, preview) : `${formatRupees(unitPrice)} ${priceUnitSuffix(kind, priceUnit)}`}
          </Text>
        </View>
      ) : null}
      {deposit > 0 ? (
        <MutedText className="text-[11px] leading-snug">
          Plus a {formatRupees(deposit)} refundable security deposit, settled directly with the owner (not included above).
        </MutedText>
      ) : null}

      <FormError message={error} />
    </Sheet>
  );
}

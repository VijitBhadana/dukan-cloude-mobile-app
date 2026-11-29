// Booking a vehicle from an Agriculture transport shop — goods delivery or the truck on hire
// (website: TransportBookingModal in frontend/components/transport-details.tsx, same checks).

import { Check, Clock, Package, Truck, Users, Weight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { bookingPriceLine, formatRupees, type BookingDetails } from '@/lib/domain/booking-details';
import {
  SERVICE_LABELS,
  deliveryChargeText,
  hasTransportRates,
  hourlyRateText,
  minHoursOf,
  transportQuote,
  type TransportDetails,
  type TransportService,
} from '@/lib/domain/transport-details';
import { useTheme } from '@/lib/theme/theme-provider';
import { DateTimeField, Field, onlyDigits, TextBox, todayIso } from '../forms/fields';
import { FormError, InfoNote, Sheet } from '../forms/sheet';

const NUMERIC_KEYS = new Set(['durationHours', 'distanceKm']);

export function TransportBookingSheet({
  visible,
  productName,
  transport,
  initial,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  productName: string;
  transport: TransportDetails | null | undefined;
  initial?: BookingDetails | null;
  onClose: () => void;
  onSubmit: (details: BookingDetails) => Promise<void>;
}) {
  const { colors } = useTheme();
  const offered: TransportService[] = hasTransportRates(transport) ? transport.services : [];
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = Object.fromEntries(
      Object.entries(initial ?? {})
        .filter(([k, val]) => k !== 'kind' && k !== 'priceUnit' && val != null && typeof val !== 'object')
        .map(([k, val]) => [k, String(val)]),
    );
    if (!offered.includes(v.service as TransportService)) v.service = offered.length === 1 ? offered[0] : '';
    return v;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = todayIso();
  const set = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  const quote = transportQuote(transport, values.service);
  const hourly = values.service === 'HOURLY';
  const perKm = quote?.priceUnit === 'PER_KM';
  const minHours = minHoursOf(transport);
  const required = ['service', 'pickup', 'drop', 'goodsDescription', 'goodsQuantity', 'startDate', 'phone', ...(hourly ? ['durationHours'] : perKm ? ['distanceKm'] : [])];
  const problem =
    values.phone && !/^[6-9]\d{9}$/.test(values.phone)
      ? 'Enter a valid 10-digit mobile number.'
      : hourly && values.durationHours && Number(values.durationHours) < minHours
        ? `This truck is hired out for at least ${minHours} hours.`
        : null;
  const canSubmit = Boolean(quote) && !problem && required.every((key) => (NUMERIC_KEYS.has(key) ? Number(values[key]) > 0 : Boolean(values[key]?.trim())));
  const rateSuffix = quote?.priceUnit === 'PER_HOUR' ? '/ hour' : perKm ? '/ km' : '/ trip';

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    const details: BookingDetails = { kind: 'TRANSPORT' };
    for (const key of [...required, 'startTime', 'notes']) {
      const value = values[key]?.trim();
      if (value) details[key] = NUMERIC_KEYS.has(key) ? Number(value) : value;
    }
    try {
      await onSubmit(details);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your transport details — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const text = (key: string, placeholder: string) => (
    <TextBox value={values[key] ?? ''} onChangeText={(v) => set(key, v.slice(0, 300))} placeholder={placeholder} />
  );
  const num = (key: string, placeholder: string) => (
    <TextBox value={values[key] ?? ''} onChangeText={(v) => set(key, onlyDigits(v, 4))} placeholder={placeholder} keyboardType="number-pad" />
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      icon={Truck}
      title="Transport details"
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
      <MutedText className="text-xs">Tell the transporter from where to where, what goods and when.</MutedText>

      {offered.length > 1 ? (
        <Field label="What do you need?" required>
          <View className="gap-2">
            {offered.map((service) => {
              const selected = values.service === service;
              const Icon = service === 'DELIVERY' ? Package : Clock;
              return (
                <Pressable
                  key={service}
                  onPress={() => set('service', service)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={cn('flex-row items-center gap-2.5 rounded-xl border p-3', selected ? 'border-brand bg-brand-soft' : 'border-border bg-bg')}
                >
                  <View className={cn('h-8 w-8 items-center justify-center rounded-lg', selected ? 'bg-brand' : 'bg-surface')}>
                    <Icon size={15} color={selected ? colors['brand-ink'] : colors['ink-muted']} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-body-semibold text-sm">{service === 'DELIVERY' ? 'Deliver my goods' : 'Hire by the hour'}</Text>
                    <Text className="font-body-semibold text-xs text-brand">
                      {service === 'DELIVERY' ? deliveryChargeText(transport!) : hourlyRateText(transport!)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Field>
      ) : offered.length === 1 ? (
        <InfoNote icon={offered[0] === 'DELIVERY' ? Package : Clock}>
          {SERVICE_LABELS[offered[0]]} · {offered[0] === 'DELIVERY' ? deliveryChargeText(transport!) : hourlyRateText(transport!)}
        </InfoNote>
      ) : (
        <FormError message="The seller hasn't added delivery / hire rates for this vehicle yet." />
      )}

      <Field label="Pickup location (from)" required>{text('pickup', 'e.g. Village Rasulpur, near the temple')}</Field>
      <Field label="Drop location (to)" required>{text('drop', 'e.g. Meerut Sabzi Mandi, gate 2')}</Field>
      <Field label="What goods?" required>{text('goodsDescription', 'e.g. Potatoes, wheat bags, fertiliser')}</Field>
      <Field label="How much?" required>
        {text('goodsQuantity', 'e.g. 20 bags / 10 quintal / 500 kg')}
        {hasTransportRates(transport) ? (
          <View className="mt-1.5 flex-row items-center gap-1">
            <Weight size={11} color={colors['ink-muted']} />
            <MutedText className="text-[11px]">This vehicle carries up to {transport.capacity}.</MutedText>
          </View>
        ) : null}
      </Field>
      <Field label={hourly ? 'Date needed' : 'Pickup date'} required>
        <DateTimeField value={values.startDate} onChange={(v) => set('startDate', v)} min={today} />
      </Field>
      <Field label={hourly ? 'Start time' : 'Pickup time'}>
        <DateTimeField mode="time" value={values.startTime} onChange={(v) => set('startTime', v)} clearable />
      </Field>
      {hourly ? <Field label="For how many hours?" required>{num('durationHours', minHours > 1 ? `Min. ${minHours}` : 'e.g. 3')}</Field> : null}
      {perKm ? (
        <Field label="Approx. distance (km)" required hint={`The delivery charge is ${formatRupees(quote!.unitPrice)} × km.`}>
          {num('distanceKm', 'e.g. 25')}
        </Field>
      ) : null}
      <Field label="Your mobile number" required>
        <TextBox value={values.phone ?? ''} onChangeText={(v) => set('phone', onlyDigits(v, 10))} placeholder="The driver will call you on this number" keyboardType="phone-pad" />
      </Field>
      {hasTransportRates(transport) ? (
        <View className="flex-row items-start gap-1.5">
          <Users size={12} color={colors['ink-muted']} style={{ marginTop: 1 }} />
          <MutedText className="flex-1 text-[11px] leading-snug">
            {transport.loadingHelp ? 'Loading / unloading help is included.' : 'Loading / unloading help is not included — arrange your own labour.'}
          </MutedText>
        </View>
      ) : null}
      {problem ? <Text className="font-body-medium text-xs text-accent">{problem}</Text> : null}
      <Field label="Anything else? (optional)">
        <TextBox multiline value={values.notes ?? ''} onChangeText={(v) => set('notes', v.slice(0, 500))} placeholder="e.g. Narrow lane, call before coming" />
      </Field>
      {quote ? (
        <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand-soft/50 px-3.5 py-2.5">
          <MutedText className="text-xs">{canSubmit ? 'Estimated total' : 'Rate'}</MutedText>
          <Text className="font-body-semibold text-xs text-brand">
            {canSubmit
              ? bookingPriceLine(quote.unitPrice, quote.priceUnit, { durationHours: Number(values.durationHours), distanceKm: Number(values.distanceKm) })
              : `${formatRupees(quote.unitPrice)} ${rateSuffix}`}
          </Text>
        </View>
      ) : null}
      <FormError message={error} />
    </Sheet>
  );
}

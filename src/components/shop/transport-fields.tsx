// The vehicle & rates part of the "Add vehicle" form (website: TransportFieldsEditor in
// frontend/components/transport-details.tsx).

import { View } from 'react-native';
import { TRANSPORT_VEHICLES, type TransportFormValues, type TransportService } from '@/lib/domain/transport-details';
import { MutedText } from '../ui/text';
import { ChoiceChips, Field, MultiChips, onlyDigits, TextBox } from '../forms/fields';

const SERVICE_OPTION: Record<TransportService, string> = { DELIVERY: 'Goods delivery', HOURLY: 'Truck on hire (per hour)' };

export function TransportFields({ values, onChange }: { values: TransportFormValues; onChange: (values: TransportFormValues) => void }) {
  const set = (key: string, value: string | string[]) => onChange({ ...values, [key]: value });
  const text = (key: string) => (typeof values[key] === 'string' ? (values[key] as string) : '');
  const services = (Array.isArray(values.services) ? values.services : []) as TransportService[];
  const perKm = text('deliveryChargeUnit') === 'PER_KM';
  const labels = services.map((s) => SERVICE_OPTION[s]);

  return (
    <View className="gap-4 rounded-xl border border-border bg-bg/40 p-3.5">
      <MutedText className="font-body-semibold text-xs uppercase tracking-wide">Vehicle & rates</MutedText>

      <Field label="Vehicle type" required>
        <ChoiceChips options={TRANSPORT_VEHICLES} value={text('vehicleType')} onChange={(v) => set('vehicleType', v)} />
        {text('vehicleType') === 'Other' ? (
          <View className="mt-2">
            <TextBox value={text('otherVehicle')} onChangeText={(v) => set('otherVehicle', v.slice(0, 60))} placeholder="e.g. Mahindra Jeeto" />
          </View>
        ) : null}
      </Field>

      <Field label="Load capacity" required>
        <TextBox value={text('capacity')} onChangeText={(v) => set('capacity', v.slice(0, 60))} placeholder="e.g. 750 kg / 1 ton / 40 bags" />
      </Field>
      <Field label="Service area">
        <TextBox value={text('serviceArea')} onChangeText={(v) => set('serviceArea', v.slice(0, 120))} placeholder="e.g. Meerut + 50 km" />
      </Field>

      <Field label="What do you offer?" required hint="Tick both if buyers can send goods with you, or hire the truck with driver by the hour.">
        <MultiChips
          options={Object.values(SERVICE_OPTION)}
          value={labels}
          onChange={(picked) =>
            set(
              'services',
              (Object.keys(SERVICE_OPTION) as TransportService[]).filter((s) => picked.includes(SERVICE_OPTION[s])),
            )
          }
        />
      </Field>

      {services.includes('DELIVERY') ? (
        <Field label="Delivery charge" required hint={perKm ? 'Buyer pays this × the distance (km) of the delivery.' : 'Buyer pays this once for each delivery.'}>
          <View className="gap-2">
            <TextBox prefix="₹" value={text('deliveryCharge')} onChangeText={(v) => set('deliveryCharge', onlyDigits(v, 7))} placeholder={perKm ? '25' : '500'} keyboardType="number-pad" />
            <ChoiceChips wide options={['PER_TRIP', 'PER_KM'] as const} value={perKm ? 'PER_KM' : 'PER_TRIP'} onChange={(v) => v && set('deliveryChargeUnit', v)} render={(o) => (o === 'PER_KM' ? 'Per km' : 'Per trip')} />
          </View>
        </Field>
      ) : null}

      {services.includes('HOURLY') ? (
        <View className="flex-row gap-3">
          <Field label="Rate per hour" required>
            <TextBox prefix="₹" value={text('hourlyRate')} onChangeText={(v) => set('hourlyRate', onlyDigits(v, 7))} placeholder="400" keyboardType="number-pad" />
          </Field>
          <Field label="Minimum hours">
            <TextBox value={text('minHours')} onChangeText={(v) => set('minHours', onlyDigits(v, 2))} placeholder="e.g. 2" keyboardType="number-pad" />
          </Field>
        </View>
      ) : null}

      <Field label="Loading / unloading help" required>
        <ChoiceChips wide options={['YES', 'NO'] as const} value={text('loadingHelp') as 'YES' | 'NO' | ''} onChange={(v) => set('loadingHelp', v)} render={(o) => (o === 'YES' ? 'Included' : 'Not included')} />
      </Field>
    </View>
  );
}

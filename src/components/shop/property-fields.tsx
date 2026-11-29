// The property part of the "Add a property" form (website: PropertyFieldsEditor in
// frontend/components/property-details.tsx) — driven by the same PROPERTY_FIELDS list.

import { View } from 'react-native';
import { priceUnitLabel, type PriceUnit, type PropertyType } from '@/lib/domain/booking-details';
import {
  PROPERTY_FIELDS,
  PROPERTY_TYPE_LABELS,
  RENT_ONLY_TYPES,
  RENT_UNIT_OPTIONS,
  fieldApplies,
  isFieldRequired,
  propertyFormListingFor,
  rentUnitWord,
  type PropertyField,
  type PropertyFormValues,
} from '@/lib/domain/property-details';
import { MutedText } from '../ui/text';
import { ChoiceChips, DateTimeField, Field, MultiChips, onlyDigits, TextBox } from '../forms/fields';

export function PropertyFields({
  type,
  values,
  onChange,
  rentUnit,
  onRentUnitChange,
}: {
  type: PropertyType;
  values: PropertyFormValues;
  onChange: (values: PropertyFormValues) => void;
  rentUnit: PriceUnit;
  onRentUnitChange: (unit: PriceUnit) => void;
}) {
  const listingFor = propertyFormListingFor(type, values);
  const set = (key: string, value: string | string[]) => onChange({ ...values, [key]: value });
  const fields = listingFor ? PROPERTY_FIELDS.filter((field) => fieldApplies(field, type, listingFor)) : [];

  return (
    <View className="gap-4 rounded-xl border border-border bg-bg/40 p-3.5">
      <MutedText className="font-body-semibold text-xs uppercase tracking-wide">{PROPERTY_TYPE_LABELS[type]} details</MutedText>

      {!RENT_ONLY_TYPES.includes(type) ? (
        <Field label="Listing for" required>
          <ChoiceChips wide options={['RENT', 'SALE'] as const} value={listingFor ?? ''} onChange={(v) => set('listingFor', v)} render={(o) => (o === 'RENT' ? 'For rent' : 'For sale')} />
        </Field>
      ) : null}

      {listingFor === 'RENT' ? (
        <Field label="Rent is charged">
          <ChoiceChips options={RENT_UNIT_OPTIONS[type]} value={rentUnit} onChange={(v) => v && onRentUnitChange(v)} render={(u) => priceUnitLabel('PROPERTY', u)} />
        </Field>
      ) : null}

      {fields.map((field) => (
        <Field
          key={field.key}
          label={field.key === 'minDuration' ? `Minimum rent period (${rentUnitWord(rentUnit)}s)` : field.label}
          required={isFieldRequired(field, type)}
        >
          <FieldInput field={field} value={values[field.key]} onChange={(value) => set(field.key, value)} />
        </Field>
      ))}
    </View>
  );
}

function FieldInput({ field, value, onChange }: { field: PropertyField; value: string | string[] | undefined; onChange: (value: string | string[]) => void }) {
  const text = typeof value === 'string' ? value : '';
  switch (field.type) {
    case 'select':
      return <ChoiceChips clearable options={field.options!} value={text} onChange={onChange} />;
    case 'multi':
      return <MultiChips options={field.options!} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case 'number':
      return <TextBox value={text} onChangeText={(v) => onChange(onlyDigits(v, 11))} placeholder={field.placeholder} keyboardType="number-pad" />;
    case 'date':
      return <DateTimeField value={text} onChange={onChange} clearable />;
    default:
      return <TextBox value={text} onChangeText={(v) => onChange(v.slice(0, 200))} placeholder={field.placeholder} />;
  }
}

// Small form pieces shared by the booking, checkout, shop and product forms (Phase 3).

import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CalendarDays, Clock, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from '../ui/text';

/** "YYYY-MM-DD" in the phone's time zone — what the backend and the website use for dates. */
export function isoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayIso() {
  return isoDate(new Date());
}

function prettyDate(value: string) {
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function prettyTime(value: string) {
  const [h, m] = value.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return value;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/** Label (with a red * when required) above any control. */
export function Field({ label, required, hint, children, className }: { label: string; required?: boolean; hint?: string; children: ReactNode; className?: string }) {
  return (
    <View className={cn('min-w-0 flex-1', className)}>
      <Text className="mb-1.5 font-body-semibold text-[13px]">
        {label}
        {required ? <Text className="font-body-semibold text-[13px] text-accent"> *</Text> : null}
      </Text>
      {children}
      {hint ? <Text className="mt-1.5 text-[11px] leading-snug text-ink-muted">{hint}</Text> : null}
    </View>
  );
}

/** Plain bordered text box (the website's inputClass). */
export function TextBox({ className, multiline, prefix, ...props }: TextInputProps & { className?: string; prefix?: string }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      className={cn(
        'flex-row rounded-xl border px-3.5',
        multiline ? 'min-h-[80px] items-start py-2.5' : 'h-12 items-center',
        focused ? 'border-brand bg-surface' : 'border-border bg-bg',
        className,
      )}
    >
      {prefix ? <Text className="mr-1.5 font-body-semibold text-sm text-ink-muted">{prefix}</Text> : null}
      <TextInput
        placeholderTextColor={colors['ink-muted']}
        selectionColor={colors.brand}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={cn('flex-1 font-body text-[14px] text-ink', multiline ? 'min-h-[56px] py-0' : 'h-full')}
        {...props}
      />
    </View>
  );
}

/** One choice out of a few, as pills — tap again to clear when `clearable`. */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  clearable,
  wide,
  render,
}: {
  options: readonly T[];
  value: T | '' | undefined;
  onChange: (value: T | '') => void;
  clearable?: boolean;
  wide?: boolean;
  render?: (option: T) => string;
}) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {options.map((option) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(selected && clearable ? '' : option)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={cn('rounded-xl border px-3 py-2', wide && 'flex-1 items-center', selected ? 'border-brand bg-brand-soft' : 'border-border bg-bg')}
          >
            <Text className={cn('text-xs', selected ? 'font-body-semibold text-brand' : 'font-body-medium text-ink-muted')}>
              {render ? render(option) : option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Several choices as pills. */
export function MultiChips({ options, value, onChange }: { options: readonly string[]; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {options.map((option) => {
        const selected = value.includes(option);
        return (
          <Pressable
            key={option}
            onPress={() => onChange(selected ? value.filter((v) => v !== option) : [...value, option])}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            className={cn('rounded-xl border px-3 py-2', selected ? 'border-brand bg-brand-soft' : 'border-border bg-bg')}
          >
            <Text className={cn('text-xs', selected ? 'font-body-semibold text-brand' : 'font-body-medium text-ink-muted')}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Date ("YYYY-MM-DD") or time ("HH:MM") picked with the phone's own picker. */
export function DateTimeField({
  mode = 'date',
  value,
  onChange,
  min,
  placeholder,
  clearable,
}: {
  mode?: 'date' | 'time';
  value: string | undefined;
  onChange: (value: string) => void;
  /** Earliest date allowed ("YYYY-MM-DD"). */
  min?: string;
  placeholder?: string;
  clearable?: boolean;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const Icon = mode === 'date' ? CalendarDays : Clock;

  const current = (() => {
    if (mode === 'date') return value ? new Date(`${value}T00:00:00`) : min ? new Date(`${min}T00:00:00`) : new Date();
    const d = new Date();
    if (value) {
      const [h, m] = value.split(':').map(Number);
      d.setHours(h || 0, m || 0, 0, 0);
    }
    return d;
  })();

  function handle(event: DateTimePickerEvent, picked?: Date) {
    if (Platform.OS !== 'ios') setOpen(false);
    if (event.type !== 'set' || !picked) return;
    if (mode === 'date') onChange(isoDate(picked));
    else onChange(`${String(picked.getHours()).padStart(2, '0')}:${String(picked.getMinutes()).padStart(2, '0')}`);
  }

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        className="h-12 flex-row items-center gap-2 rounded-xl border border-border bg-bg px-3.5"
      >
        <Icon size={16} color={value ? colors.brand : colors['ink-muted']} />
        <Text className={cn('flex-1 text-[14px]', !value && 'text-ink-muted')} numberOfLines={1}>
          {value ? (mode === 'date' ? prettyDate(value) : prettyTime(value)) : (placeholder ?? (mode === 'date' ? 'Pick a date' : 'Pick a time'))}
        </Text>
        {value && clearable ? (
          <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityLabel="Clear">
            <X size={15} color={colors['ink-muted']} />
          </Pressable>
        ) : null}
      </Pressable>
      {open ? (
        <DateTimePicker
          value={current}
          mode={mode}
          onChange={handle}
          minimumDate={mode === 'date' && min ? new Date(`${min}T00:00:00`) : undefined}
        />
      ) : null}
    </View>
  );
}

/** Digits only, at most `max` long. */
export const onlyDigits = (v: string, max = 9) => v.replace(/\D/g, '').slice(0, max);

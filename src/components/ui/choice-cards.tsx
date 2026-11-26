import { Check } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { Pressable, View } from 'react-native';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from './text';

type Option<T extends string> = {
  value: T;
  label: string;
  text?: string;
  icon?: ComponentType<{ size?: number; color?: string }>;
};

/** Big tappable cards — the website's "I want to sign up as" role picker. */
export function ChoiceCards<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-2.5">
      {options.map(({ value: v, label, text, icon: Icon }) => {
        const active = v === value;
        return (
          <Pressable
            key={v}
            onPress={() => onChange(v)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            className={cn(
              'flex-row items-center gap-3 rounded-2xl border p-3.5',
              active ? 'border-brand bg-brand-soft/70' : 'border-border bg-surface',
            )}
          >
            {Icon ? (
              <View className={cn('h-10 w-10 items-center justify-center rounded-xl', active ? 'bg-brand' : 'bg-bg')}>
                <Icon size={19} color={active ? colors['brand-ink'] : colors['ink-muted']} />
              </View>
            ) : null}
            <View className="flex-1">
              <Text className={cn('font-body-semibold text-[15px]', active && 'text-brand')}>{label}</Text>
              {text ? <Text className="mt-0.5 text-xs text-ink-muted">{text}</Text> : null}
            </View>
            <View
              className={cn(
                'h-6 w-6 items-center justify-center rounded-full border',
                active ? 'border-brand bg-brand' : 'border-border',
              )}
            >
              {active ? <Check size={14} strokeWidth={3} color={colors['brand-ink']} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Small pill buttons in a wrapping row — e.g. vehicle type, theme. */
export function ChipSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label?: string;
  options: readonly { value: T; label: string }[];
  value: T | '';
  onChange: (value: T) => void;
  error?: string;
}) {
  return (
    <View>
      {label ? <Text className="mb-2 font-body-semibold text-[13px]">{label}</Text> : null}
      <View className="flex-row flex-wrap gap-2">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              className={cn(
                'h-10 min-w-[30%] flex-grow items-center justify-center rounded-xl border px-3',
                active ? 'border-brand bg-brand-soft/70' : 'border-border bg-surface',
              )}
            >
              <Text className={cn('font-body-semibold text-[13px]', active ? 'text-brand' : 'text-ink-muted')}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text className="mt-1.5 text-xs text-accent">{error}</Text> : null}
    </View>
  );
}

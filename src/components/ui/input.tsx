import { forwardRef, useState, type ComponentRef, type ComponentType } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from './text';

type IconType = ComponentType<{ size?: number; color?: string }>;

type Props = TextInputProps & {
  label?: string;
  hint?: string;
  icon?: IconType;
  error?: string;
  className?: string;
};

/** Label + leading icon + field — the website's AuthField with authInputClass. */
export const Input = forwardRef<ComponentRef<typeof TextInput>, Props>(function Input(
  { label, hint, icon: Icon, error, className, onFocus, onBlur, ...props },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View className={className}>
      {label ? (
        <View className="mb-2 flex-row items-baseline justify-between gap-3">
          <Text className="font-body-semibold text-[13px]">{label}</Text>
          {hint ? <Text className="text-xs text-ink-muted">{hint}</Text> : null}
        </View>
      ) : null}
      <View
        className={cn(
          'h-12 flex-row items-center rounded-xl border',
          focused ? 'border-brand bg-surface' : 'border-border bg-bg/60',
          error && 'border-accent',
        )}
      >
        {Icon ? (
          <View className="pl-4">
            <Icon size={17} color={focused ? colors.brand : colors['ink-muted']} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          className={cn('h-full flex-1 font-body text-[15px] text-ink', Icon ? 'pl-3 pr-4' : 'px-4')}
          placeholderTextColor={colors['ink-muted']}
          selectionColor={colors.brand}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
      </View>
      {error ? <Text className="mt-1.5 text-xs text-accent">{error}</Text> : null}
    </View>
  );
});

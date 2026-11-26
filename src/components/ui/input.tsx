import { forwardRef, useState, type ComponentRef, type ComponentType, type ReactNode } from 'react';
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
  /** Fixed text before the value, e.g. "+91". */
  prefix?: string;
  /** Element at the right edge, e.g. the show-password button. */
  right?: ReactNode;
  className?: string;
};

/** Label + leading icon + field — the website's AuthField with authInputClass. */
export const Input = forwardRef<ComponentRef<typeof TextInput>, Props>(function Input(
  { label, hint, icon: Icon, error, prefix, right, className, multiline, onFocus, onBlur, ...props },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View className={className}>
      {label ? (
        <View className="mb-2 flex-row items-baseline justify-between gap-3">
          <Text className="font-body-semibold text-[13px]">{label}</Text>
          {hint ? <Text className="shrink text-right text-xs text-ink-muted">{hint}</Text> : null}
        </View>
      ) : null}
      <View
        className={cn(
          'flex-row rounded-xl border',
          multiline ? 'min-h-[88px] items-start py-3' : 'h-12 items-center',
          focused ? 'border-brand bg-surface' : 'border-border bg-bg/60',
          error && 'border-accent',
        )}
      >
        {Icon ? (
          <View className={cn('pl-4', multiline && 'pt-0.5')}>
            <Icon size={17} color={focused ? colors.brand : colors['ink-muted']} />
          </View>
        ) : null}
        {prefix ? (
          <Text className="ml-3 border-r border-border pr-2.5 text-[15px] text-ink-muted">{prefix}</Text>
        ) : null}
        <TextInput
          ref={ref}
          className={cn(
            'flex-1 font-body text-[15px] text-ink',
            multiline ? 'min-h-[60px] py-0' : 'h-full',
            Icon || prefix ? 'pl-3' : 'pl-4',
            right ? 'pr-1' : 'pr-4',
          )}
          placeholderTextColor={colors['ink-muted']}
          selectionColor={colors.brand}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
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
        {right ? <View className="pr-1.5">{right}</View> : null}
      </View>
      {error ? <Text className="mt-1.5 text-xs text-accent">{error}</Text> : null}
    </View>
  );
});

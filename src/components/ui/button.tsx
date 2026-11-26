import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View, type PressableProps } from 'react-native';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/theme-provider';

type Variant = 'primary' | 'outline' | 'ghost';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  className?: string;
};

// Same shapes as the website: primary = authSubmitClass (h-12 rounded-xl bg-brand,
// soft brand glow), outline = AuthSwitch's bordered button.
const base = 'h-12 w-full flex-row items-center justify-center gap-2 rounded-xl px-4';
const variants: Record<Variant, { box: string; text: string }> = {
  primary: { box: 'bg-brand', text: 'text-brand-ink' },
  outline: { box: 'border border-border bg-surface', text: 'text-ink' },
  ghost: { box: '', text: 'text-brand' },
};

export function Button({ title, variant = 'primary', loading, icon, disabled, className, style, ...props }: Props) {
  const { colors, glow } = useTheme();
  const v = variants[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      className={cn(base, v.box, isDisabled && 'opacity-60', className)}
      style={(state) => [
        variant === 'primary' && {
          shadowColor: colors.brand,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.25 * glow,
          shadowRadius: 8,
          elevation: glow > 0 ? 3 : 0,
        },
        state.pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors['brand-ink'] : colors.brand} />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text className={cn('font-body-semibold text-[15px]', v.text)}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

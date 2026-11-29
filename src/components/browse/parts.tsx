// Small building blocks shared by the browsing screens (Phase 2).

import { router } from 'expo-router';
import { ArrowLeft, Star, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Rating } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { cn } from '@/lib/cn';
import { homeFor } from '@/lib/roles';
import { useTheme } from '@/lib/theme/theme-provider';
import { MutedText, Text } from '../ui/text';

/** Back to the previous screen — or home when the screen was opened from a link. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace(homeFor(useAuth.getState().user?.role));
}

/** Round icon button (back, share, heart...). `onImage` = white on a dark glass circle. */
export function IconButton({
  icon: Icon,
  label,
  onImage,
  color,
  fill,
  className,
  ...props
}: Omit<PressableProps, 'children'> & {
  icon: LucideIcon;
  label: string;
  onImage?: boolean;
  color?: string;
  fill?: string;
  className?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      className={cn(
        'h-10 w-10 items-center justify-center rounded-full',
        onImage ? 'bg-black/45' : 'border border-border bg-surface',
        className,
      )}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
      {...props}
    >
      <Icon size={19} color={color ?? (onImage ? '#fff' : colors.ink)} fill={fill ?? 'transparent'} />
    </Pressable>
  );
}

/** Top bar for pushed screens: back button, title, optional actions on the right. */
export function TopBar({ title, subtitle, right }: { title?: string; subtitle?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center gap-3 border-b border-border bg-surface px-3 pb-2.5"
      style={{ paddingTop: insets.top + 8 }}
    >
      <IconButton icon={ArrowLeft} label="Back" onPress={goBack} className="border-0 bg-transparent" />
      <View className="min-w-0 flex-1">
        {title ? (
          <Text className="font-display text-[17px]" numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <MutedText className="text-xs" numberOfLines={1}>
            {subtitle}
          </MutedText>
        ) : null}
      </View>
      {right ? <View className="flex-row items-center gap-2">{right}</View> : null}
    </View>
  );
}

/** Section title with an optional action on the right ("View all"). */
export function SectionHeader({
  title,
  subtitle,
  action,
  onAction,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <View className={cn('mb-3 flex-row items-end justify-between gap-3', className)}>
      <View className="min-w-0 flex-1">
        <Text className="font-display text-lg">{title}</Text>
        {subtitle ? <MutedText className="mt-0.5 text-xs">{subtitle}</MutedText> : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text className="font-body-semibold text-[13px] text-brand">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Pill chip: filters, categories, recent searches. */
export function Chip({
  label,
  active,
  icon,
  onPress,
  className,
}: {
  label: string;
  active?: boolean;
  icon?: ReactNode;
  onPress?: () => void;
  className?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      className={cn(
        'max-w-full flex-row items-center gap-1.5 rounded-full border px-3 py-2',
        active ? 'border-brand bg-brand' : 'border-border bg-surface',
        className,
      )}
    >
      {icon}
      <Text
        className={cn('shrink text-xs', active ? 'font-body-semibold text-brand-ink' : 'font-body-medium text-ink')}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Dashed box for "nothing here yet" — the website's empty state. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-6 py-10">
      {Icon ? (
        <View className="mb-1 h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
          <Icon size={22} color={colors.brand} />
        </View>
      ) : null}
      <Text className="text-center font-display text-base">{title}</Text>
      {text ? <MutedText className="text-center">{text}</MutedText> : null}
      {action ? <View className="mt-2 w-full items-center">{action}</View> : null}
    </View>
  );
}

/** Grey placeholder that gently pulses while content loads. */
export function Skeleton({ className }: { className?: string }) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View className={cn('rounded-lg bg-surface-hover', className)} style={{ opacity }} />;
}

/** Buyers' average stars, or "New" until someone who received an order rates it. */
export function RatingBadge({ rating }: { rating?: Rating }) {
  if (!rating?.count || rating.avg == null) {
    return (
      <View className="rounded-full bg-surface-hover px-2 py-0.5">
        <Text className="font-body-semibold text-[10px] text-ink-muted">New</Text>
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 dark:bg-amber-400/10">
      <Star size={11} color="#B45309" fill="#B45309" />
      <Text className="font-body-bold text-[11px] text-amber-700 dark:text-amber-300">{rating.avg.toFixed(1)}</Text>
      <Text className="text-[11px] text-amber-700 opacity-70 dark:text-amber-300">({rating.count})</Text>
    </View>
  );
}

/** Small "icon + text" fact row used on cards. */
export function Meta({ icon: Icon, text, color, className }: { icon: LucideIcon; text: string; color?: string; className?: string }) {
  const { colors } = useTheme();
  return (
    <View className={cn('min-w-0 flex-row items-center gap-1', className)}>
      <Icon size={12} color={color ?? colors['ink-muted']} />
      <Text className={cn('shrink text-xs', !color && 'text-ink-muted')} style={color ? { color } : undefined} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

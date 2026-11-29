import { X, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme/theme-provider';
import { MutedText, Text } from '../ui/text';

/**
 * Bottom sheet with an icon + title header, a scrolling body and a fixed footer — the app's
 * version of the website's form modals (booking details, checkout, add product...).
 */
export function Sheet({
  visible,
  onClose,
  icon: Icon,
  title,
  subtitle,
  children,
  footer,
  dismissable = true,
}: {
  visible: boolean;
  onClose: () => void;
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** False while something is saving, or on a "done" step that needs its own button. */
  dismissable?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (dismissable) onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable className="flex-1 bg-black/55" onPress={close} accessibilityLabel="Close" />
        <View className="max-h-[92%] overflow-hidden rounded-t-3xl bg-surface">
          <View className="flex-row items-start gap-3 border-b border-border px-5 pb-3.5 pt-4">
            {Icon ? (
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-brand-soft">
                <Icon size={18} color={colors.brand} />
              </View>
            ) : null}
            <View className="min-w-0 flex-1">
              <Text className="font-display text-base">{title}</Text>
              {subtitle ? (
                <MutedText className="text-xs" numberOfLines={2}>
                  {subtitle}
                </MutedText>
              ) : null}
            </View>
            {dismissable ? (
              <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" className="h-8 w-8 items-center justify-center">
                <X size={18} color={colors['ink-muted']} />
              </Pressable>
            ) : null}
          </View>
          <ScrollView contentContainerClassName="gap-4 px-5 py-4" keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? (
            <View className="flex-row gap-2 border-t border-border bg-bg/60 px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
              {footer}
            </View>
          ) : (
            <View style={{ height: insets.bottom }} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Red note for a form error (the website's rounded accent box). */
export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2">
      <Text className="font-body-medium text-xs text-accent">{message}</Text>
    </View>
  );
}

/** Brand-tinted info strip ("Delivery orders are paid online…"). */
export function InfoNote({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-start gap-1.5 rounded-lg bg-brand-soft px-3 py-2">
      {Icon ? <Icon size={13} color={colors.brand} style={{ marginTop: 2 }} /> : null}
      <Text className="flex-1 text-xs leading-snug text-brand">{children}</Text>
    </View>
  );
}

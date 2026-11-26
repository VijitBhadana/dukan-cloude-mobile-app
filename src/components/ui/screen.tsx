import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { cn } from '@/lib/cn';

type Props = {
  children: ReactNode;
  /** Scrollable content (default) or a fixed full-height layout. */
  scroll?: boolean;
  /** Tab screens leave the bottom edge to the tab bar. */
  edges?: Edge[];
  className?: string;
};

/** Page wrapper: safe-area padding on the website's `bg-bg` background. */
export function Screen({ children, scroll = true, edges = ['top'], className }: Props) {
  return (
    // The theme provider already paints `bg`; SafeAreaView (third-party) takes plain styles.
    <SafeAreaView edges={edges} style={{ flex: 1 }}>
      {scroll ? (
        <ScrollView
          contentContainerClassName={cn('px-4 pb-10 pt-4', className)}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View className={cn('flex-1 px-4 pt-4', className)}>{children}</View>
      )}
    </SafeAreaView>
  );
}

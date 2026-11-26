import { View, type ViewProps } from 'react-native';
import { cn } from '@/lib/cn';

/** The website's card: `rounded-2xl border border-border bg-surface shadow-card`. */
export function Card({ className, style, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn('rounded-2xl border border-border bg-surface', className)}
      style={[
        // shadow-card: 0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.12)
        { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 2 },
        style,
      ]}
      {...props}
    />
  );
}

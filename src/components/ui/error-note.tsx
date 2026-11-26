import { AlertCircle } from 'lucide-react-native';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from './text';

/** The website's AuthError: marigold note with an alert icon. */
export function ErrorNote({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start gap-2.5 rounded-xl border border-accent/25 bg-accent-soft px-4 py-3"
    >
      <AlertCircle size={16} color={colors.accent} style={{ marginTop: 1 }} />
      <Text className="flex-1 text-[13px] leading-snug text-accent">{message}</Text>
    </View>
  );
}

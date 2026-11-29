import { useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { useTheme } from '@/lib/theme/theme-provider';
import { MutedText, Text } from '../ui/text';

const LABELS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Excellent'];

/** Stars under a received order (website: order-rating.tsx). Rating again updates it. */
export function OrderRating({ orderId, initialRating }: { orderId: string; initialRating: number | null }) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [rating, setRating] = useState(initialRating ?? 0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function rate(value: number) {
    const previous = rating;
    setRating(value);
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await api.orders.rate(orderId, { rating: value });
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ['orders', 'mine'] });
    } catch (err) {
      setRating(previous);
      setError(err instanceof ApiError ? err.message : 'Could not save your rating.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="mt-3 border-t border-border pt-3">
      <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
        <MutedText className="font-body-medium text-xs">{rating ? 'Your rating' : 'Rate this shop'}</MutedText>
        <View className="flex-row">
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              key={value}
              disabled={saving}
              onPress={() => rate(value)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`${value} star${value === 1 ? '' : 's'} — ${LABELS[value]}`}
              className="p-0.5"
            >
              <Star size={22} color={value <= rating ? '#FBBF24' : colors['ink-muted']} fill={value <= rating ? '#FBBF24' : 'transparent'} />
            </Pressable>
          ))}
        </View>
        {rating > 0 ? <Text className="font-body-semibold text-xs">{LABELS[rating]}</Text> : null}
        {saved ? <Text className="text-xs text-emerald-600">Thanks — saved!</Text> : null}
      </View>
      {error ? <Text className="mt-1 text-xs text-accent">{error}</Text> : null}
    </View>
  );
}

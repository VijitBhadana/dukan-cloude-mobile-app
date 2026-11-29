import { Image } from 'expo-image';
import { View } from 'react-native';
import { cn } from '@/lib/cn';
import { bookingDocuments, formatBookingDetails, type BookingDetails } from '@/lib/domain/booking-details';
import { MutedText, Text } from '../ui/text';

/** Compact label / value list of a booking — cart, My orders and the seller's orders (website: BookingDetailsSummary). */
export function BookingSummary({ details, className }: { details: BookingDetails | null | undefined; className?: string }) {
  const rows = formatBookingDetails(details);
  const documents = bookingDocuments(details);
  if (rows.length === 0 && documents.length === 0) return null;
  return (
    <View className={cn('rounded-lg bg-bg px-2.5 py-2', className)}>
      {rows.map((row) => (
        <View key={row.label} className="flex-row gap-3 py-0.5">
          <MutedText className="w-[38%] text-[11px]">{row.label}</MutedText>
          <Text className="flex-1 font-body-medium text-[11px]">{row.value}</Text>
        </View>
      ))}
      {documents.length > 0 ? (
        <View className="mt-2 flex-row flex-wrap gap-2">
          {documents.map(({ key, label, doc }) => (
            <View key={key}>
              <Image source={{ uri: doc.dataUrl }} style={{ width: 80, height: 56, borderRadius: 8 }} contentFit="cover" accessibilityLabel={label} />
              <MutedText className="mt-0.5 text-[10px]">{label}</MutedText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

import { Image } from 'expo-image';
import { View } from 'react-native';
import { Text } from './text';

/** Profile photo, or the first letter of the name on the brand tint. */
export function Avatar({ name, url, size = 48 }: { name: string; url?: string | null; size?: number }) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-brand-soft"
      style={{ width: size, height: size }}
    >
      {url ? (
        <Image source={{ uri: url }} style={{ width: size, height: size }} contentFit="cover" transition={150} />
      ) : (
        <Text className="font-display text-brand" style={{ fontSize: size * 0.4 }}>
          {name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      )}
    </View>
  );
}

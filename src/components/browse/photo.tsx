import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { withImageParams } from '@/lib/domain/cloude-styles';

/**
 * A photo that fills its parent (give the parent a size / aspect ratio). Unsplash URLs get
 * resized; shop photos stored as data URLs are shown as they are. `shade` darkens the bottom
 * like the website's `bg-gradient-to-t from-black/60` so white labels stay readable.
 */
export function Photo({
  uri,
  width = 600,
  shade,
  label,
}: {
  uri: string | null | undefined;
  /** Requested width for resizable (Unsplash) images. */
  width?: number;
  shade?: 'bottom' | 'full';
  label?: string;
}) {
  return (
    <View style={StyleSheet.absoluteFill} className="bg-brand-soft">
      {uri ? (
        <Image
          source={{ uri: withImageParams(uri, `w=${width}&q=75&auto=format&fit=crop`) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          accessibilityLabel={label}
        />
      ) : null}
      {shade ? (
        <LinearGradient
          colors={shade === 'full' ? ['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.65)'] : ['transparent', 'rgba(0,0,0,0.6)']}
          locations={shade === 'full' ? [0, 0.4, 1] : [0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

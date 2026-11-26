import { Image } from 'expo-image';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme/theme-provider';

const icon = require('../../../assets/brand/dukancloude-logo-icon.png');
const wordmark = require('../../../assets/brand/dukancloude-logo-wordmark.png');
const wordmarkDark = require('../../../assets/brand/dukancloude-logo-wordmark-dark.png');

/** Shop icon + "DukanCloude" wordmark, as in the website navbar (dark wordmark in dark mode). */
export function Logo({ size = 36, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  const { scheme } = useTheme();
  // Wordmark files are 858×101; the navbar shows it at 23px tall next to a ~36px icon.
  const wordmarkHeight = Math.round(size * 0.55);
  return (
    <View className="flex-row items-center gap-2.5">
      <Image source={icon} style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="DukanCloude" />
      {showWordmark ? (
        <Image
          source={scheme === 'dark' ? wordmarkDark : wordmark}
          style={{ height: wordmarkHeight, width: Math.round((wordmarkHeight * 858) / 101) }}
          contentFit="contain"
        />
      ) : null}
    </View>
  );
}

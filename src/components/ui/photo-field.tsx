import { Image } from 'expo-image';
import { ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { cn } from '@/lib/cn';
import { pickPhoto, PhotoPermissionError, type PhotoSource } from '@/lib/image';
import { useTheme } from '@/lib/theme/theme-provider';
import { Text } from './text';

/** Asks "Camera or Gallery?" and resolves with the choice (null = cancelled). */
export function askPhotoSource(title: string): Promise<PhotoSource | null> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      undefined,
      [
        { text: 'Take photo', onPress: () => resolve('camera') },
        { text: 'Choose from gallery', onPress: () => resolve('gallery') },
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

/** Photo of an ID (Aadhaar card, driving licence) — the website's PhotoField. */
export function PhotoField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  error?: string;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function choose() {
    const source = await askPhotoSource(label);
    if (!source) return;
    setBusy(true);
    setProblem(null);
    try {
      const dataUrl = await pickPhoto(source);
      if (dataUrl) onChange(dataUrl);
    } catch (err) {
      setProblem(err instanceof PhotoPermissionError ? err.message : 'Could not read this photo — try another one.');
    } finally {
      setBusy(false);
    }
  }

  const message = problem ?? error;
  return (
    <View>
      <View className="mb-2 flex-row items-baseline justify-between">
        <Text className="font-body-semibold text-[13px]">{label}</Text>
        <Text className="text-xs text-ink-muted">Required</Text>
      </View>
      <Pressable
        onPress={choose}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: photo added, tap to change` : `${label}: add a photo`}
        className={cn(
          'flex-row items-center gap-3 rounded-xl border border-dashed p-2.5',
          value ? 'border-brand/50 bg-brand-soft/40' : 'border-border bg-surface',
          message && !value && 'border-accent',
        )}
      >
        <View className="h-14 w-20 items-center justify-center overflow-hidden rounded-lg bg-bg">
          {busy ? (
            <ActivityIndicator color={colors.brand} />
          ) : value ? (
            <Image source={{ uri: value }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : (
            <ImagePlus size={20} color={colors['ink-muted']} />
          )}
        </View>
        <View className="flex-1">
          <Text className="font-body-semibold text-sm">{value ? 'Photo added' : 'Add a clear photo'}</Text>
          <Text className="text-xs text-ink-muted">{value ? 'Tap to change it' : 'Camera or gallery — every detail readable'}</Text>
        </View>
      </Pressable>
      {message ? <Text className="mt-1.5 text-xs text-accent">{message}</Text> : null}
    </View>
  );
}

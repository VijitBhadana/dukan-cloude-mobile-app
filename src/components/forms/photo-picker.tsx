import { ImagePlus, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { pickPhoto } from '@/lib/image';
import { useTheme } from '@/lib/theme/theme-provider';
import { Photo } from '../browse/photo';
import { askPhotoSource } from '../ui/photo-field';
import { MutedText, Text } from '../ui/text';

/**
 * Pick one photo (camera or gallery), shrunk to a JPEG data URL — the website's photo box on
 * the post-ad and add-product forms. Website sizes: product / shop 1000px at 0.75.
 */
export function PhotoPicker({
  value,
  onChange,
  title = 'Upload a photo',
  hint = 'A clear, well-lit shot sells best',
  maxWidth = 1000,
  quality = 0.75,
}: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  title?: string;
  hint?: string;
  maxWidth?: number;
  quality?: number;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  async function pick() {
    const source = await askPhotoSource(title);
    if (!source) return;
    setBusy(true);
    try {
      const dataUrl = await pickPhoto(source, { maxWidth, quality });
      if (dataUrl) onChange(dataUrl);
    } catch (e) {
      Alert.alert('Photo', e instanceof Error ? e.message : 'Could not read that photo — try another one.');
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <View className="flex-row items-center gap-3">
        <View className="h-24 w-24 overflow-hidden rounded-xl border border-border">
          <Photo uri={value} width={300} />
          <Pressable
            onPress={() => onChange(null)}
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
            className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-black/60"
          >
            <X size={12} color="#fff" />
          </Pressable>
        </View>
        <Pressable onPress={pick} className="rounded-full border border-border px-3.5 py-2" accessibilityRole="button">
          <Text className="font-body-semibold text-xs">Change photo</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={pick}
      disabled={busy}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-xl border border-dashed border-border bg-bg px-4 py-3.5"
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-brand-soft">
        {busy ? <ActivityIndicator color={colors.brand} /> : <ImagePlus size={20} color={colors.brand} />}
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-body-semibold text-sm">{title}</Text>
        <MutedText className="text-xs">{hint}</MutedText>
      </View>
    </Pressable>
  );
}

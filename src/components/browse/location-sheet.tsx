import { ChevronDown, Globe, LocateFixed, MapPin, Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { detectLocation, locateTypedCity } from '@/lib/location/geo';
import { locationLabel, useUserLocation } from '@/lib/location/store';
import { useTheme } from '@/lib/theme/theme-provider';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { MutedText, Text } from '../ui/text';

// Cities buyers pick most — one tap instead of typing.
const POPULAR = ['Meerut', 'Delhi', 'Noida', 'Ghaziabad', 'Lucknow', 'Jaipur', 'Mumbai', 'Bengaluru'];

/** The header button showing the chosen area; opens the picker. */
export function LocationChip({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const location = useUserLocation((s) => s.location);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={location ? `Location: ${locationLabel(location)}. Change` : 'Choose your location'}
      className="min-w-0 flex-row items-center gap-1.5"
      hitSlop={6}
    >
      <MapPin size={16} color={colors.brand} />
      <View className="min-w-0 shrink">
        <MutedText className="text-[10px] uppercase tracking-wider">Shops near</MutedText>
        <View className="flex-row items-center gap-0.5">
          <Text className="shrink font-body-semibold text-[14px]" numberOfLines={1}>
            {location ? locationLabel(location) : 'All cities'}
          </Text>
          <ChevronDown size={15} color={colors.ink} />
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Location picker (website: navbar location picker). Use the phone's location, type a city
 * or colony, or choose "All cities". The choice stays on this phone.
 */
export function LocationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { location, set } = useUserLocation();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState<'gps' | 'typed' | null>(null);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setError(null);
    setTyped('');
    onClose();
  }

  async function pickGps() {
    setBusy('gps');
    setError(null);
    try {
      await set(await detectLocation());
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not detect your location — type your city instead.');
    } finally {
      setBusy(null);
    }
  }

  async function pickTyped(name = typed) {
    if (!name.trim()) return;
    setBusy('typed');
    setError(null);
    try {
      await set(await locateTypedCity(name, location));
      close();
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close} statusBarTranslucent>
      <Pressable className="flex-1 bg-black/50" onPress={close} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="rounded-t-3xl bg-surface px-5 pt-3" style={{ paddingBottom: insets.bottom + 20 }}>
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-border" />
          <View className="mb-1 flex-row items-center justify-between">
            <Text className="font-display text-lg">Choose your location</Text>
            <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <X size={20} color={colors['ink-muted']} />
            </Pressable>
          </View>
          <MutedText className="mb-4">We show shops, services and jobs in and around this area.</MutedText>

          <Button
            title="Use my current location"
            loading={busy === 'gps'}
            disabled={busy !== null}
            icon={<LocateFixed size={18} color={colors['brand-ink']} />}
            onPress={pickGps}
          />

          <View className="my-4 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-border" />
            <MutedText className="text-xs">or type your city / area</MutedText>
            <View className="h-px flex-1 bg-border" />
          </View>

          <Input
            icon={Search}
            placeholder="e.g. Meerut, or Ganga Nagar"
            value={typed}
            onChangeText={setTyped}
            returnKeyType="search"
            onSubmitEditing={() => pickTyped()}
            autoCorrect={false}
            right={
              busy === 'typed' ? (
                <ActivityIndicator color={colors.brand} style={{ marginRight: 10 }} />
              ) : typed.trim() ? (
                <Pressable onPress={() => pickTyped()} className="mr-1 rounded-lg bg-brand px-3 py-1.5" accessibilityRole="button">
                  <Text className="font-body-semibold text-xs text-brand-ink">Set</Text>
                </Pressable>
              ) : null
            }
          />

          {error ? <Text className="mt-3 text-[13px] text-accent">{error}</Text> : null}

          <View className="mt-4 flex-row flex-wrap gap-2">
            {POPULAR.map((city) => (
              <Pressable
                key={city}
                onPress={() => pickTyped(city)}
                disabled={busy !== null}
                className="rounded-full border border-border bg-bg px-3 py-1.5"
                accessibilityRole="button"
              >
                <Text className="text-xs">{city}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={async () => {
              await set(null);
              close();
            }}
            className="mt-5 flex-row items-center gap-2 self-start"
            accessibilityRole="button"
          >
            <Globe size={16} color={colors.brand} />
            <Text className="font-body-semibold text-[13px] text-brand">Show all cities</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

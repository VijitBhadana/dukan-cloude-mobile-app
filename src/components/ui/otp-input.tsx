import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { cn } from '@/lib/cn';
import { Text } from './text';

const LENGTH = 6;

/** Six boxes for the email code. One hidden field underneath, so paste and SMS-autofill work. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  error?: boolean;
}) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel="6-digit code">
      <View className="flex-row justify-between gap-2">
        {Array.from({ length: LENGTH }).map((_, i) => {
          const char = value[i] ?? '';
          const active = focused && i === Math.min(value.length, LENGTH - 1);
          return (
            <View
              key={i}
              className={cn(
                'h-14 flex-1 items-center justify-center rounded-xl border bg-surface',
                active ? 'border-brand' : char ? 'border-ink-muted/40' : 'border-border',
                error && 'border-accent',
              )}
            >
              <Text className="font-display-semibold text-2xl">{char}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => {
          const code = t.replace(/\D/g, '').slice(0, LENGTH);
          onChange(code);
          if (code.length === LENGTH) onComplete?.(code);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        autoFocus
        caretHidden
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
    </Pressable>
  );
}

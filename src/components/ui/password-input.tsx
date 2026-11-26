import { Eye, EyeOff, Lock } from 'lucide-react-native';
import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, type TextInputProps } from 'react-native';
import { useTheme } from '@/lib/theme/theme-provider';
import { Input } from './input';

type Props = TextInputProps & { label?: string; hint?: string; error?: string; className?: string };

/** Password field with the eye button to show / hide what was typed. */
export const PasswordInput = forwardRef<ComponentRef<typeof TextInput>, Props>(function PasswordInput(props, ref) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <Input
      ref={ref}
      icon={Lock}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      right={
        <Pressable
          onPress={() => setVisible((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-lg"
        >
          {visible ? <EyeOff size={17} color={colors['ink-muted']} /> : <Eye size={17} color={colors['ink-muted']} />}
        </Pressable>
      }
      {...props}
    />
  );
});

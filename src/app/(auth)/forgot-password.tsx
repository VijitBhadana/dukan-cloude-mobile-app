import { router, useLocalSearchParams } from 'expo-router';
import { KeyRound, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ErrorNote } from '@/components/ui/error-note';
import { Input } from '@/components/ui/input';
import { OtpInput } from '@/components/ui/otp-input';
import { PasswordInput } from '@/components/ui/password-input';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import { emailField } from '@/lib/auth/schemas';
import { useAuth } from '@/lib/auth/store';
import { goHome } from '@/lib/roles';
import { useTheme } from '@/lib/theme/theme-provider';
import { formatSeconds, useCountdown } from '@/lib/use-countdown';

/** Two steps on one screen: email → code + new password. Then signs straight in. */
export default function ForgotPassword() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ email?: string }>();
  const login = useAuth((s) => s.login);
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const { left, restart } = useCountdown(60);

  async function sendCode() {
    const parsed = emailField.safeParse(email);
    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.issues[0]?.message });
      return;
    }
    setFieldErrors({});
    setError('');
    setLoading(true);
    try {
      await api.auth.forgotPassword(parsed.data);
      setEmail(parsed.data);
      setStep('reset');
      restart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the code. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function reset() {
    const problems: typeof fieldErrors = {};
    if (password.length < 6) problems.password = 'Use at least 6 characters';
    if (confirm !== password) problems.confirm = 'The two passwords do not match';
    setFieldErrors(problems);
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    if (Object.keys(problems).length) return;
    setError('');
    setLoading(true);
    try {
      await api.auth.resetPassword(email, code, password);
      // The new password works right away — sign in for them.
      try {
        const user = await login(email, password);
        goHome(user.role);
      } catch {
        router.replace('/(auth)/login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <View className="mb-5 h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
          <KeyRound size={26} color={colors.brand} />
        </View>

        {step === 'email' ? (
          <>
            <Heading className="text-3xl">Forgot password?</Heading>
            <MutedText className="mt-2">{"Enter your account email. We'll send you a 6-digit code to set a new password."}</MutedText>
            <View className="mt-8 gap-5">
              <Input
                label="Email"
                icon={Mail}
                placeholder="you@example.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={sendCode}
                returnKeyType="send"
                error={fieldErrors.email}
              />
              {error ? <ErrorNote message={error} /> : null}
              <Button title="Send code" loading={loading} onPress={sendCode} />
            </View>
          </>
        ) : (
          <>
            <Heading className="text-3xl">Set a new password</Heading>
            <MutedText className="mt-2">
              If <Text className="font-body-semibold">{email}</Text> has an account, a code is in its inbox now.
            </MutedText>
            <View className="mt-7 gap-5">
              <View>
                <Text className="mb-2 font-body-semibold text-[13px]">6-digit code</Text>
                <OtpInput value={code} onChange={setCode} />
              </View>
              <PasswordInput
                label="New password"
                hint="At least 6 characters"
                placeholder="Create a new password"
                autoComplete="new-password"
                textContentType="newPassword"
                value={password}
                onChangeText={setPassword}
                error={fieldErrors.password}
              />
              <PasswordInput
                label="Confirm new password"
                placeholder="Type it again"
                autoComplete="new-password"
                value={confirm}
                onChangeText={setConfirm}
                error={fieldErrors.confirm}
              />
              {error ? <ErrorNote message={error} /> : null}
              <Button title="Save password and log in" loading={loading} onPress={reset} />
            </View>
            <View className="mt-6 items-center gap-3">
              {left > 0 ? (
                <Text className="text-sm text-ink-muted">Resend code in {formatSeconds(left)}</Text>
              ) : (
                <Pressable onPress={sendCode} disabled={loading} accessibilityRole="button" hitSlop={8}>
                  <Text className="font-body-semibold text-sm text-brand">Resend code</Text>
                </Pressable>
              )}
              <Pressable onPress={() => setStep('email')} accessibilityRole="button" hitSlop={8}>
                <Text className="text-sm text-ink-muted">Use a different email</Text>
              </Pressable>
            </View>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

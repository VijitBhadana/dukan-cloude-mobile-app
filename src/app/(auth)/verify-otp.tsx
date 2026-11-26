import { router, useLocalSearchParams } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ErrorNote } from '@/components/ui/error-note';
import { OtpInput } from '@/components/ui/otp-input';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import { useAuth } from '@/lib/auth/store';
import { goHome } from '@/lib/roles';
import { useTheme } from '@/lib/theme/theme-provider';
import { formatSeconds, useCountdown } from '@/lib/use-countdown';

/** Step after sign-up (or logging in before verifying): the 6-digit code from the email. */
export default function VerifyOtp() {
  const { colors } = useTheme();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const setSession = useAuth((s) => s.setSession);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const { left, restart } = useCountdown(60);

  async function verify(otp = code) {
    if (otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setError('');
    setNotice('');
    setVerifying(true);
    try {
      const res = await api.auth.verifyOtp(email, otp);
      await setSession(res);
      goHome(res.user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the code. Please try again.');
      setCode('');
    } finally {
      setVerifying(false);
    }
  }

  async function resend() {
    setError('');
    setNotice('');
    setResending(true);
    try {
      await api.auth.resendOtp(email);
      setNotice('A new code is on its way. Check your inbox and spam folder.');
      restart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a new code.');
    } finally {
      setResending(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <View className="mb-5 h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
          <MailCheck size={26} color={colors.brand} />
        </View>
        <Heading className="text-3xl">Check your email</Heading>
        <MutedText className="mt-2">
          We sent a 6-digit code to <Text className="font-body-semibold">{email}</Text>. Enter it below to finish.
        </MutedText>

        <View className="mt-8">
          <OtpInput value={code} onChange={setCode} onComplete={(c) => verify(c)} error={!!error} />
        </View>

        <View className="mt-6 gap-4">
          {error ? <ErrorNote message={error} /> : null}
          {notice ? <Text className="text-center text-[13px] text-brand">{notice}</Text> : null}
          <Button title="Verify and continue" loading={verifying} onPress={() => verify()} />
        </View>

        <View className="mt-6 items-center gap-3">
          {left > 0 ? (
            <Text className="text-sm text-ink-muted">{`Didn't get it? You can resend in ${formatSeconds(left)}`}</Text>
          ) : (
            <Pressable onPress={resend} disabled={resending} accessibilityRole="button" hitSlop={8}>
              <Text className="font-body-semibold text-sm text-brand">{resending ? 'Sending…' : 'Resend code'}</Text>
            </Pressable>
          )}
          <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={8}>
            <Text className="text-sm text-ink-muted">Wrong email? Go back</Text>
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

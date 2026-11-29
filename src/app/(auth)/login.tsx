import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { GoogleButton, OrDivider } from '@/components/google-button';
import { Button } from '@/components/ui/button';
import { ErrorNote } from '@/components/ui/error-note';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/ui/logo';
import { PasswordInput } from '@/components/ui/password-input';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { loginSchema, type LoginForm } from '@/lib/auth/schemas';
import { useAuth } from '@/lib/auth/store';
import { goHome } from '@/lib/roles';

export default function Login() {
  const login = useAuth((s) => s.login);
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle);
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  // Google found no account with that email — accounts are only made with the sign-up form.
  const [noAccount, setNoAccount] = useState(false);
  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError('');
    try {
      const user = await login(email.trim(), password);
      goHome(user.role);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
        // The backend has just emailed a fresh code.
        router.push({ pathname: '/(auth)/verify-otp', params: { email: email.trim() } });
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not log in. Please try again.');
    }
  });

  /** Logs in to the account (buyer, seller or delivery) that already uses this Google email. */
  async function onGoogle() {
    setError('');
    setNoAccount(false);
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result) goHome(result.user.role);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NO_ACCOUNT') setNoAccount(true);
      setError(err instanceof Error ? err.message : 'Could not log in with Google.');
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <View className="mb-7">
          <View className="mb-5">
            <Logo size={48} showWordmark={false} />
          </View>
          <Heading className="text-3xl">Welcome back</Heading>
          <MutedText className="mt-2">Log in to your DukanCloude account.</MutedText>
        </View>

        <GoogleButton onPress={onGoogle} loading={googleLoading} />
        <MutedText className="mt-2 text-center text-xs">For accounts already created with that Google email.</MutedText>
        {noAccount ? (
          <View className="mt-4 gap-3">
            <ErrorNote message={error} />
            <Button title="Create an account" variant="outline" onPress={() => router.replace('/(auth)/register')} />
          </View>
        ) : null}
        <View className="my-6">
          <OrDivider label="or log in with email" />
        </View>

        <View className="gap-5">
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                label="Email"
                icon={Mail}
                placeholder="you@example.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.email?.message}
              />
            )}
          />
          <View>
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <PasswordInput
                  label="Password"
                  placeholder="Your password"
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => onSubmit()}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.password?.message}
                />
              )}
            />
            <Pressable
              className="mt-2 self-end py-1"
              accessibilityRole="link"
              onPress={() =>
                router.push({ pathname: '/(auth)/forgot-password', params: { email: getValues('email').trim() } })
              }
            >
              <Text className="font-body-semibold text-[13px] text-brand">Forgot password?</Text>
            </Pressable>
          </View>

          {error && !noAccount ? <ErrorNote message={error} /> : null}
          <Button title="Log in" loading={isSubmitting} onPress={() => onSubmit()} />
        </View>

        <View className="mt-8 flex-row flex-wrap items-center justify-center gap-1">
          <Text className="text-sm text-ink-muted">New to DukanCloude?</Text>
          <Link href="/(auth)/register" replace asChild>
            <Pressable accessibilityRole="link" hitSlop={8}>
              <Text className="font-body-semibold text-sm text-brand">Create an account</Text>
            </Pressable>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

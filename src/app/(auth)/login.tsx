// Week 0: a working email + password login so the whole chain (phone → Wi-Fi → backend →
// role-based sections) can be tested on a real phone. Phase 1 rebuilds this screen with
// email OTP, Google Sign-In, forgot password and form validation.

import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ErrorNote } from '@/components/ui/error-note';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/ui/logo';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/store';
import { homeFor } from '@/lib/roles';

export default function Login() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (router.canDismiss()) router.dismissAll();
      router.replace(homeFor(user.role));
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
        setError('Your email is not verified yet. OTP verification comes in the next update — verify on the website for now.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not log in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <View className="mb-8">
          <View className="mb-6">
            <Logo size={48} showWordmark={false} />
          </View>
          <Heading className="text-3xl">Welcome back</Heading>
          <MutedText className="mt-2">Log in to your DukanCloude account — buyer, seller or delivery partner.</MutedText>
        </View>

        <View className="gap-5">
          <Input
            label="Email"
            icon={Mail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
            returnKeyType="next"
          />
          <Input
            label="Password"
            icon={Lock}
            placeholder="Your password"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            value={password}
            onChangeText={setPassword}
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
          {error ? <ErrorNote message={error} /> : null}
          <Button title="Log in" loading={loading} onPress={onSubmit} />
        </View>

        <View className="mt-8 flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Text className="text-xs text-ink-muted">New to DukanCloude?</Text>
          <View className="h-px flex-1 bg-border" />
        </View>
        <Button className="mt-4" variant="outline" title="Create an account" onPress={() => router.push('/(auth)/register')} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

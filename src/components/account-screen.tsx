import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ChevronRight, Heart, LogIn, LogOut, Moon, Smartphone, Sun, UserPen, UserPlus } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api/endpoints';
import { useAuth } from '@/lib/auth/store';
import { APP_VERSION } from '@/lib/config';
import { useThemePreference, type ThemePreference } from '@/lib/theme/preference';
import { useTheme } from '@/lib/theme/theme-provider';
import { ServerStatus } from './server-status';
import { Avatar } from './ui/avatar';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Screen } from './ui/screen';
import { Heading, MutedText, Text } from './ui/text';

const ROLE_LABEL = { BUYER: 'Buyer', SELLER: 'Seller', DELIVERY: 'Delivery partner', ADMIN: 'Admin' } as const;

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'Phone', icon: Smartphone },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

function SectionLabel({ children }: { children: string }) {
  return <Text className="mb-2 mt-8 font-body-semibold text-[11px] uppercase tracking-[1.5px] text-ink-muted">{children}</Text>;
}

/** Account tab for every role: profile, appearance, connection, logout. */
export function AccountScreen() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const preference = useThemePreference((s) => s.preference);
  const setPreference = useThemePreference((s) => s.setPreference);
  const { data: me } = useQuery({ queryKey: ['users', 'me'], queryFn: api.users.me, enabled: !!user });

  function confirmLogout() {
    Alert.alert('Log out?', 'You can log back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  }

  return (
    <Screen>
      <Heading>Account</Heading>

      {user ? (
        <Card className="mt-6">
          <View className="flex-row items-center gap-3 p-5">
            <Avatar name={user.name} url={me?.avatarUrl} size={56} />
            <View className="flex-1">
              <Text className="font-body-semibold text-[16px]" numberOfLines={1}>
                {user.name}
              </Text>
              <MutedText numberOfLines={1}>{user.email}</MutedText>
              <View className="mt-1.5 self-start rounded-full bg-brand-soft px-2.5 py-0.5">
                <Text className="font-body-semibold text-xs text-brand">{ROLE_LABEL[user.role]}</Text>
              </View>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            className="flex-row items-center gap-3 border-t border-border px-5 py-4"
          >
            <UserPen size={18} color={colors.brand} />
            <Text className="flex-1 font-body-medium text-[15px]">Edit profile</Text>
            <ChevronRight size={18} color={colors['ink-muted']} />
          </Pressable>
          {user.role === 'BUYER' ? (
            <Pressable
              onPress={() => router.push('/wishlist')}
              accessibilityRole="button"
              className="flex-row items-center gap-3 border-t border-border px-5 py-4"
            >
              <Heart size={18} color={colors.brand} />
              <Text className="flex-1 font-body-medium text-[15px]">Saved shops</Text>
              <ChevronRight size={18} color={colors['ink-muted']} />
            </Pressable>
          ) : null}
        </Card>
      ) : (
        <Card className="mt-6 gap-3 p-5">
          <Text className="font-body-semibold text-[15px]">{"You're browsing as a guest"}</Text>
          <MutedText>Log in to place orders, chat with sellers, post ads or deliver orders.</MutedText>
          <Button title="Log in" icon={<LogIn size={18} color={colors['brand-ink']} />} onPress={() => router.push('/(auth)/login')} />
          <Button
            title="Create an account"
            variant="outline"
            icon={<UserPlus size={18} color={colors.ink} />}
            onPress={() => router.push('/(auth)/register')}
          />
        </Card>
      )}

      <SectionLabel>Appearance</SectionLabel>
      <View className="flex-row gap-2">
        {THEMES.map(({ value, label, icon: Icon }) => {
          const active = preference === value;
          return (
            <Pressable
              key={value}
              onPress={() => setPreference(value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              className={cn(
                'h-16 flex-1 items-center justify-center gap-1 rounded-xl border',
                active ? 'border-brand bg-brand-soft/70' : 'border-border bg-surface',
              )}
            >
              <Icon size={18} color={active ? colors.brand : colors['ink-muted']} />
              <Text className={cn('font-body-semibold text-xs', active ? 'text-brand' : 'text-ink-muted')}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <MutedText className="mt-2 text-xs">{`"Phone" follows your phone's light / dark setting.`}</MutedText>

      <SectionLabel>Connection</SectionLabel>
      <ServerStatus />
      <Text className="mt-4 text-xs text-ink-muted">App version {APP_VERSION}</Text>

      {user ? (
        <Button
          className="mt-8"
          title="Log out"
          variant="outline"
          icon={<LogOut size={18} color={colors.ink} />}
          onPress={confirmLogout}
        />
      ) : null}
    </Screen>
  );
}

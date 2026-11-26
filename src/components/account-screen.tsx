import { router } from 'expo-router';
import { LogIn, LogOut, UserPlus } from 'lucide-react-native';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth/store';
import { APP_VERSION } from '@/lib/config';
import { useTheme } from '@/lib/theme/theme-provider';
import { ServerStatus } from './server-status';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Screen } from './ui/screen';
import { Heading, MutedText, Text } from './ui/text';

const ROLE_LABEL = { BUYER: 'Buyer', SELLER: 'Seller', DELIVERY: 'Delivery partner', ADMIN: 'Admin' } as const;

/** Account tab for every role. Phase 1 adds profile editing, addresses and settings. */
export function AccountScreen() {
  const { colors, scheme } = useTheme();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);

  return (
    <Screen>
      <Heading>Account</Heading>

      {user ? (
        <Card className="mt-6 p-5">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
              <Text className="font-display text-lg text-brand">{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View className="flex-1">
              <Text className="font-body-semibold text-[15px]">{user.name}</Text>
              <MutedText>{user.email}</MutedText>
            </View>
            <View className="rounded-full bg-brand-soft px-2.5 py-1">
              <Text className="font-body-semibold text-xs text-brand">{ROLE_LABEL[user.role]}</Text>
            </View>
          </View>
        </Card>
      ) : (
        <Card className="mt-6 gap-3 p-5">
          <Text className="font-body-semibold text-[15px]">You're browsing as a guest</Text>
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

      <Text className="mb-2 mt-8 font-body-semibold text-[11px] uppercase tracking-[1.5px] text-ink-muted">
        Connection
      </Text>
      <ServerStatus />

      <Text className="mt-4 text-xs text-ink-muted">
        Theme follows your phone ({scheme} mode) · App version {APP_VERSION}
      </Text>

      {user ? (
        <Button
          className="mt-8"
          title="Log out"
          variant="outline"
          icon={<LogOut size={18} color={colors.ink} />}
          onPress={async () => {
            await logout();
            router.replace('/');
          }}
        />
      ) : null}
    </Screen>
  );
}

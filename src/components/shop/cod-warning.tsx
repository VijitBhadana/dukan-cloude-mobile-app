import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AlertTriangle, Ban } from 'lucide-react-native';
import { Modal, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import { useAuth } from '@/lib/auth/store';
import { ME_KEY, useMe } from '@/lib/cart';
import { useTheme } from '@/lib/theme/theme-provider';

/**
 * The website's bucket-warning-modal: a buyer who missed a Cash-on-Delivery order sees a
 * one-time warning; a suspended buyer is told why and can only log out.
 */
export function CodWarning() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const { data: me } = useMe();
  if (user?.role !== 'BUYER' || !me || (!me.isSuspended && !me.pendingCodWarning)) return null;

  async function ack() {
    qc.setQueryData(ME_KEY, { ...me, pendingCodWarning: false });
    await api.users.ackWarning().catch(() => {});
  }

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View className="w-full max-w-[400px] items-center rounded-2xl bg-surface p-6">
          {me.isSuspended ? (
            <>
              <View className="h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
                <Ban size={22} color={colors.accent} />
              </View>
              <Text className="mt-4 font-display text-lg">Account suspended</Text>
              <MutedText className="mt-2 text-center">
                Your account has been suspended for repeatedly not collecting or accepting Cash on Delivery orders. Contact support if you think
                this is a mistake.
              </MutedText>
              <Button
                className="mt-5 bg-accent"
                title="Log out"
                onPress={async () => {
                  await logout();
                  router.replace('/');
                }}
              />
            </>
          ) : (
            <>
              <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
                <AlertTriangle size={22} color={colors.brand} />
              </View>
              <Text className="mt-4 font-display text-lg">{"Please don't do this again"}</Text>
              <MutedText className="mt-2 text-center">
                {"You didn't collect or accept a Cash on Delivery order. If this happens one more time, your account will be suspended."}
              </MutedText>
              <Button className="mt-5" title="I understand" onPress={ack} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

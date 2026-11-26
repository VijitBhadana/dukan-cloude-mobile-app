import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { ExternalLink } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText } from '@/components/ui/text';
import { useAuth } from '@/lib/auth/store';
import { SITE_URL } from '@/lib/config';
import { useTheme } from '@/lib/theme/theme-provider';

/** Admins sign in on the app too, but the admin panel stays on the website. */
export default function AdminOnWeb() {
  const { colors } = useTheme();
  const logout = useAuth((s) => s.logout);
  return (
    <Screen>
      <Logo />
      <Card className="mt-8 gap-4 p-5">
        <Heading className="text-xl">Admin panel is on the website</Heading>
        <MutedText>
          Approvals, Cloudes, announcements, ads and theme settings are managed from the web admin panel.
        </MutedText>
        <Button
          title="Open admin panel"
          icon={<ExternalLink size={18} color={colors['brand-ink']} />}
          onPress={() => Linking.openURL(`${SITE_URL}/admin`)}
        />
        <Button
          title="Log out"
          variant="outline"
          onPress={async () => {
            await logout();
            router.replace('/');
          }}
        />
      </Card>
    </Screen>
  );
}

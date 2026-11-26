import { House } from 'lucide-react-native';
import { View } from 'react-native';
import { ComingSoon } from '@/components/coming-soon';
import { ServerStatus } from '@/components/server-status';
import { Logo } from '@/components/ui/logo';

export default function BuyerHome() {
  return (
    <ComingSoon
      header={
        <View className="mb-6 gap-4">
          <Logo />
          <ServerStatus />
        </View>
      }
      title="Home"
      icon={House}
      phase="Phase 2 — Buyer browsing"
      features={[
        'All Cloudes and categories',
        'Banners and admin ads',
        'Fresh listings and shops near you',
        'Trending listings and jobs',
      ]}
    />
  );
}

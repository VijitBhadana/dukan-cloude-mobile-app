import { LayoutDashboard } from 'lucide-react-native';
import { View } from 'react-native';
import { ComingSoon } from '@/components/coming-soon';
import { ServerStatus } from '@/components/server-status';
import { Logo } from '@/components/ui/logo';

export default function SellerDashboard() {
  return (
    <ComingSoon
      header={
        <View className="mb-6 gap-4">
          <Logo />
          <ServerStatus />
        </View>
      }
      title="Seller dashboard"
      icon={LayoutDashboard}
      phase="Phase 3 — Cart, orders and seller shop"
      features={["Today's orders and total sales", 'Views on your ads', 'Active plan and expiry date']}
    />
  );
}

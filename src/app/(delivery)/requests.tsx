import { Bike } from 'lucide-react-native';
import { View } from 'react-native';
import { ComingSoon } from '@/components/coming-soon';
import { ServerStatus } from '@/components/server-status';
import { Logo } from '@/components/ui/logo';

export default function DeliveryRequests() {
  return (
    <ComingSoon
      header={
        <View className="mb-6 gap-4">
          <Logo />
          <ServerStatus />
        </View>
      }
      title="Delivery requests"
      icon={Bike}
      phase="Phase 4 — Delivery partner"
      features={[
        'Set your working city / location',
        'New delivery orders from shops near you, with a push alert',
        'Accept or reject a request',
      ]}
    />
  );
}

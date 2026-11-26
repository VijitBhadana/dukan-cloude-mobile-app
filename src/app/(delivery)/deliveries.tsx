import { Truck } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function DeliveryOrders() {
  return (
    <ComingSoon
      title="My deliveries"
      icon={Truck}
      phase="Phase 4 — Delivery partner"
      features={['Orders you accepted', 'Mark picked up and delivered', 'Delivery history']}
    />
  );
}

import { Package } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function BuyerOrders() {
  return (
    <ComingSoon
      title="Orders"
      icon={Package}
      phase="Phase 3 — Cart, orders and seller shop"
      features={[
        'Order history and live status',
        'Delivery status for home-delivery orders',
        'Rate the shop after an order',
      ]}
    />
  );
}

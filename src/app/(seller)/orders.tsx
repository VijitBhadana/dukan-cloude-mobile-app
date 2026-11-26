import { ClipboardList } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function SellerOrders() {
  return (
    <ComingSoon
      title="Orders"
      icon={ClipboardList}
      phase="Phase 3 — Cart, orders and seller shop"
      features={['New orders with a push alert', 'Accept, complete or mark no-show', 'Order history']}
    />
  );
}

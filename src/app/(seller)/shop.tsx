import { Store } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function SellerShop() {
  return (
    <ComingSoon
      title="My Shop"
      icon={Store}
      phase="Phase 3 — Cart, orders and seller shop"
      features={[
        'Create and edit your shop: timings, location, UPI ID, certificates',
        'Post classified ads',
        'Add / edit products with photos, prices and stock',
        'Jobs and finance schemes (Phase 4)',
        'Buy or renew shop / ad / job plans',
      ]}
    />
  );
}

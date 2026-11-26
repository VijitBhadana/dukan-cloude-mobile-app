import { ShoppingCart } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function BuyerCart() {
  return (
    <ComingSoon
      title="Cart"
      icon={ShoppingCart}
      phase="Phase 3 — Cart, orders and seller shop"
      features={[
        'Cart with quantities and booking dates',
        'Checkout: takeaway, home delivery, dine-in, service, booking',
        'Pay at shop / cash on delivery or UPI',
      ]}
    />
  );
}

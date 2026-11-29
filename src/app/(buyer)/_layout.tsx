import { House, Package, Search, ShoppingCart, User } from 'lucide-react-native';
import { View } from 'react-native';
import { RoleTabs } from '@/components/role-tabs';
import { CodWarning } from '@/components/shop/cod-warning';
import { useCartCount } from '@/lib/cart';

// Buyers and guests — guests can browse without signing in, as on the website.
export default function BuyerLayout() {
  const cartCount = useCartCount();
  return (
    <View style={{ flex: 1 }}>
      <RoleTabs
        tabs={[
          { name: 'home', title: 'Home', icon: House },
          { name: 'search', title: 'Search', icon: Search },
          { name: 'cart', title: 'Cart', icon: ShoppingCart, badge: cartCount },
          { name: 'orders', title: 'Orders', icon: Package },
          { name: 'account', title: 'Account', icon: User },
        ]}
      />
      <CodWarning />
    </View>
  );
}

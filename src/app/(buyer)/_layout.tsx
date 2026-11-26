import { House, Package, Search, ShoppingCart, User } from 'lucide-react-native';
import { RoleTabs } from '@/components/role-tabs';

// Buyers and guests — guests can browse without signing in, as on the website.
export default function BuyerLayout() {
  return (
    <RoleTabs
      tabs={[
        { name: 'home', title: 'Home', icon: House },
        { name: 'search', title: 'Search', icon: Search },
        { name: 'cart', title: 'Cart', icon: ShoppingCart },
        { name: 'orders', title: 'Orders', icon: Package },
        { name: 'account', title: 'Account', icon: User },
      ]}
    />
  );
}

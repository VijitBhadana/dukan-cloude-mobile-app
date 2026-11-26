import { Redirect } from 'expo-router';
import { Bike, Truck, User } from 'lucide-react-native';
import { RoleTabs } from '@/components/role-tabs';
import { useAuth } from '@/lib/auth/store';
import { homeFor } from '@/lib/roles';

// Delivery partners — the website's /delivery panel.
export default function DeliveryLayout() {
  const role = useAuth((s) => s.user?.role);
  if (role !== 'DELIVERY') return <Redirect href={homeFor(role)} />;
  return (
    <RoleTabs
      tabs={[
        { name: 'requests', title: 'Requests', icon: Bike },
        { name: 'deliveries', title: 'My deliveries', icon: Truck },
        { name: 'account', title: 'Account', icon: User },
      ]}
    />
  );
}

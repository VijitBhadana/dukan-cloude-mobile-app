import { Redirect } from 'expo-router';
import { ClipboardList, LayoutDashboard, MessageCircle, Store, User } from 'lucide-react-native';
import { RoleTabs } from '@/components/role-tabs';
import { useAuth } from '@/lib/auth/store';
import { homeFor } from '@/lib/roles';

export default function SellerLayout() {
  const role = useAuth((s) => s.user?.role);
  if (role !== 'SELLER') return <Redirect href={homeFor(role)} />;
  return (
    <RoleTabs
      tabs={[
        { name: 'dashboard', title: 'Dashboard', icon: LayoutDashboard },
        { name: 'shop', title: 'My Shop', icon: Store },
        { name: 'orders', title: 'Orders', icon: ClipboardList },
        { name: 'messages', title: 'Chat', icon: MessageCircle },
        { name: 'account', title: 'Account', icon: User },
      ]}
    />
  );
}

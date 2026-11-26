import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth/store';
import { homeFor } from '@/lib/roles';

/** App start: send each role to its own section (guests browse as buyers). */
export default function Index() {
  const role = useAuth((s) => s.user?.role);
  return <Redirect href={homeFor(role)} />;
}

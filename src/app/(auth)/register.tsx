import { UserPlus } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function Register() {
  return (
    <ComingSoon
      title="Create an account"
      icon={UserPlus}
      phase="Phase 1 — Foundation and login"
      features={[
        'Buyer sign-up with email OTP or Google',
        'Seller sign-up with KYC: Aadhaar, GST / PAN (as per admin rule)',
        'Delivery partner sign-up: Aadhaar and licence photos, vehicle details, address',
      ]}
    />
  );
}

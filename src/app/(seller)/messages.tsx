import { MessageCircle } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function SellerMessages() {
  return (
    <ComingSoon
      title="Chat"
      icon={MessageCircle}
      phase="Phase 4 — Chat and notifications"
      features={['Reply to buyers and job candidates', 'Unread badges', 'Quick replies']}
    />
  );
}

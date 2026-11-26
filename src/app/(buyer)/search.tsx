import { Search } from 'lucide-react-native';
import { ComingSoon } from '@/components/coming-soon';

export default function BuyerSearch() {
  return (
    <ComingSoon
      title="Search"
      icon={Search}
      phase="Phase 2 — Buyer browsing"
      features={[
        'Search with filters: Cloude, category, price, distance, condition',
        'Sort and recent searches',
        'Nearby shops on a map',
      ]}
    />
  );
}

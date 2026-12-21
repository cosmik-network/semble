import { useAuth } from '@/hooks/useAuth';
import useUserPicksOf2026Collections from './useUserPicksOf2026Collections';

export default function useMyPicksOf2026Collection() {
  const { user } = useAuth();
  const { data, isPending } = useUserPicksOf2026Collections(user?.handle);

  // One with links wins over a newer, empty one
  const mine =
    data?.find((collection) => collection.cardCount > 0) ?? data?.[0];

  return { data: mine, isPending };
}

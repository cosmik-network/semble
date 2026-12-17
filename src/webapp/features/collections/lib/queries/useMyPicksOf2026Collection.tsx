import { useQuery } from '@tanstack/react-query';
import { normalizeTag } from '@semble/types';
import { useAuth } from '@/hooks/useAuth';
import { getTaggedItems } from '@/features/tags/lib/dal';
import { tagKeys } from '@/features/tags/lib/tagKeys';
import { PICKS_OF_2026_TAG } from '../picksOf2026';

// Under the tag's keys, so creating a collection refreshes it
export default function useMyPicksOf2026Collection() {
  const { user } = useAuth();
  const tag = normalizeTag(PICKS_OF_2026_TAG);

  return useQuery({
    queryKey: [...tagKeys.items(tag), 'mine', user?.handle ?? ''],
    queryFn: () =>
      getTaggedItems({
        tag,
        itemType: 'collection',
        user: user!.handle,
        page: 1,
        limit: 5,
      }),
    enabled: !!user,
    select: (data) => data.collections?.find((collection) => collection.uri),
  });
}

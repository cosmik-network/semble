import { useQuery } from '@tanstack/react-query';
import { normalizeTag } from '@semble/types';
import { getTaggedItems } from '@/features/tags/lib/dal';
import { tagKeys } from '@/features/tags/lib/tagKeys';
import { PICKS_OF_2026_TAG } from '../picksOf2026';

/** One person's picks, newest first, including any with no links yet */
export default function useUserPicksOf2026Collections(handle?: string) {
  const tag = normalizeTag(PICKS_OF_2026_TAG);

  return useQuery({
    // Under the tag's keys, so creating a collection refreshes it
    queryKey: [...tagKeys.items(tag), 'user', handle ?? ''],
    queryFn: () =>
      getTaggedItems({
        tag,
        itemType: 'collection',
        user: handle!,
        page: 1,
        limit: 5,
      }),
    enabled: !!handle,
    // Asked for on every home and profile visit
    staleTime: 5 * 60_000,
    // Pages link by AT-URI, which an unpublished collection lacks
    select: (data) =>
      (data.collections ?? []).filter((collection) => collection.uri),
  });
}

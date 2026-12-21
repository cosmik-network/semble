import { useQuery } from '@tanstack/react-query';
import { normalizeTag } from '@semble/types';
import { getTaggedItems } from '@/features/tags/lib/dal';
import { tagKeys } from '@/features/tags/lib/tagKeys';
import { PICKS_OF_2026_TAG } from '../picksOf2026';

/** The first page of everyone's picks, for previews that link to the full page */
export default function usePicksOf2026Collections() {
  const tag = normalizeTag(PICKS_OF_2026_TAG);

  return useQuery({
    queryKey: [...tagKeys.items(tag), 'preview'],
    queryFn: () =>
      getTaggedItems({ tag, itemType: 'collection', page: 1, limit: 16 }),
    // The endpoint regex-scans collections; refetching on every mount would
    // hammer it. New picks show up within the staleTime.
    staleTime: 5 * 60_000,
    // Same rule as the full page: CollectionCard links by AT-URI, and an empty
    // collection isn't a pick yet
    select: (data) =>
      (data.collections ?? []).filter(
        (collection) => collection.uri && collection.cardCount > 0,
      ),
  });
}

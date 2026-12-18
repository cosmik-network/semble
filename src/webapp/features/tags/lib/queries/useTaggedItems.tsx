import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { TaggedItemType } from '@semble/types';
import { getTaggedItems } from '../dal';
import { tagKeys } from '../tagKeys';

interface Props {
  tag: string;
  itemType: TaggedItemType;
  user?: string;
  limit?: number;
}

export default function useTaggedItems(props: Props) {
  const limit = props.limit ?? 16;

  return useSuspenseInfiniteQuery({
    queryKey: tagKeys.itemsInfinite(
      props.tag,
      props.itemType,
      props.user,
      limit,
    ),
    // The endpoint regex-scans notes/descriptions; minutes-stale lists are
    // fine and keep remounts from re-running the scan
    staleTime: 5 * 60_000,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getTaggedItems({
        tag: props.tag,
        itemType: props.itemType,
        user: props.user,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });
}

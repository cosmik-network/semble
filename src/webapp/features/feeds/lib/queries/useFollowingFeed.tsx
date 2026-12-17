import { useInfiniteQuery } from '@tanstack/react-query';
import { getFollowingFeed } from '../dal';
import { feedKeys } from '../feedKeys';
import { skipEmptyPages } from '../skipEmptyPages';
import { UrlType, ActivitySource, ActivityType } from '@semble/types';

interface Props {
  limit?: number;
  urlType?: UrlType;
  source?: ActivitySource;
  activityTypes?: ActivityType[];
  includeKnownBots?: boolean;
  tags?: string[];
  enabled?: boolean;
}

export default function useFollowingFeed(props?: Props) {
  const limit = props?.limit ?? 15;
  const enabled = props?.enabled ?? true;

  const query = useInfiniteQuery({
    queryKey: feedKeys.followingInfinite(
      limit,
      props?.urlType,
      props?.source,
      props?.activityTypes,
      props?.includeKnownBots,
      props?.tags,
    ),
    staleTime: 10000,
    initialPageParam: 1,
    enabled,
    queryFn: ({ pageParam = 1, signal }) => {
      return skipEmptyPages(pageParam, signal, (page) =>
        getFollowingFeed({
          limit,
          page,
          urlType: props?.urlType,
          source: props?.source,
          activityTypes: props?.activityTypes,
          includeKnownBots: props?.includeKnownBots,
          tags: props?.tags,
        }),
      );
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return query;
}

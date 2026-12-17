import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getGlobalFeed } from '../dal';
import { feedKeys } from '../feedKeys';
import { skipEmptyPages } from '../skipEmptyPages';
import { UrlType, ActivitySource, ActivityType } from '@semble/types';

interface Props {
  limit?: number;
  urlType?: UrlType;
  source?: ActivitySource;
  activityTypes?: ActivityType[];
  includeKnownBots?: boolean;
  actorIds?: string[];
  tags?: string[];
}

export default function useGlobalFeed(props?: Props) {
  const limit = props?.limit ?? 15;

  const query = useSuspenseInfiniteQuery({
    queryKey: feedKeys.infinite(
      limit,
      props?.urlType,
      props?.source,
      props?.activityTypes,
      props?.includeKnownBots,
      props?.actorIds,
      props?.tags,
    ),
    staleTime: 10000,
    initialPageParam: 1,
    queryFn: ({ pageParam = 1, signal }) => {
      return skipEmptyPages(pageParam, signal, (page) =>
        getGlobalFeed({
          limit,
          page,
          urlType: props?.urlType,
          source: props?.source,
          activityTypes: props?.activityTypes,
          includeKnownBots: props?.includeKnownBots,
          actorIds: props?.actorIds,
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

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getAnnotationsForUrl } from '../dal';
import { cardKeys } from '../cardKeys';
import { CardSortField } from '@semble/types';

interface Props {
  url: string;
  limit?: number;
  sortBy?: CardSortField;
  authorIds?: string[];
}

export default function useAnnotationsForUrl(props: Props) {
  const limit = props?.limit ?? 16;

  const annotations = useSuspenseInfiniteQuery({
    queryKey: cardKeys.annotationsForUrlInfinite(
      props.url,
      props.limit,
      props.sortBy,
      undefined,
      props.authorIds,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getAnnotationsForUrl(props.url, {
        page: pageParam,
        limit,
        cardSortBy: props.sortBy,
        authorIds: props.authorIds,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return annotations;
}

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getUrlCards } from '../dal';
import { cardKeys } from '../cardKeys';
import { CardSortField, SortOrder, UrlType } from '@semble/types';

interface Props {
  didOrHandle: string;
  limit?: number;
  sortBy?: CardSortField;
  sortOrder?: SortOrder;
  urlType?: UrlType;
  uncollected?: boolean;
  query?: string;
  /** Card types to include — defaults to URL only (backend default) */
  cardTypes?: ('URL' | 'ANNOTATION')[];
}

export default function useCards(props: Props) {
  const limit = props?.limit ?? 16;

  const cards = useSuspenseInfiniteQuery({
    queryKey: cardKeys.infinite(
      props.didOrHandle,
      props.limit,
      props.sortBy,
      props.sortOrder,
      props.urlType,
      props.uncollected,
      props.query,
      props.cardTypes,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getUrlCards(props.didOrHandle, {
        limit,
        page: pageParam,
        cardSortBy: props.sortBy,
        cardSortOrder: props.sortOrder,
        urlType: props.urlType,
        uncollected: props.uncollected,
        searchText: props.query,
        cardTypes: props.cardTypes,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return cards;
}

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getNotesForAnnotation } from '../dal';
import { cardKeys } from '../cardKeys';
import { CardSortField } from '@semble/types';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  limit?: number;
  sortBy?: CardSortField;
}

export default function useAnnotationNotes(props: Props) {
  const limit = props?.limit ?? 16;

  const notes = useSuspenseInfiniteQuery({
    queryKey: cardKeys.annotationNotesInfinite(
      props.url,
      props.exact,
      props.limit,
      props.sortBy,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getNotesForAnnotation(props.url, props.exact, {
        page: pageParam,
        limit,
        cardSortBy: props.sortBy,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return notes;
}

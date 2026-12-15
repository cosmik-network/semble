import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getLibrariesForAnnotation } from '../dal';
import { cardKeys } from '../cardKeys';
import { CardSortField } from '@semble/types';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  limit?: number;
  sortBy?: CardSortField;
}

export default function useAnnotationLibraries(props: Props) {
  const limit = props?.limit ?? 16;

  const libraries = useSuspenseInfiniteQuery({
    queryKey: cardKeys.annotationLibrariesInfinite(
      props.url,
      props.exact,
      props.limit,
      props.sortBy,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getLibrariesForAnnotation(props.url, props.exact, {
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

  return libraries;
}

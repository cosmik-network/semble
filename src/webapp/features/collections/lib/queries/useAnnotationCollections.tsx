import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getCollectionsForAnnotation } from '../dal';
import { collectionKeys } from '../collectionKeys';
import { CollectionSortField } from '@semble/types';
import { getCollectionsSortParams } from '../utils';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  limit?: number;
  sortBy?: CollectionSortField;
}

export default function useAnnotationCollections(props: Props) {
  const limit = props?.limit ?? 16;

  const collections = useSuspenseInfiniteQuery({
    queryKey: collectionKeys.forAnnotation(
      props.url,
      props.exact,
      props.limit,
      props.sortBy,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getCollectionsForAnnotation(props.url, props.exact, {
        page: pageParam,
        limit,
        collectionSortBy: props.sortBy,
        sortOrder: props.sortBy
          ? getCollectionsSortParams(props.sortBy).sortOrder
          : undefined,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return collections;
}

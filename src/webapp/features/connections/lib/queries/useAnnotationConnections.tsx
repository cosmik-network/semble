import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getConnectionsForAnnotation } from '../dal';
import { connectionKeys } from '../connectionKeys';
import {
  ConnectionType,
  GetConnectionsForAnnotationParams,
} from '@semble/types';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  limit?: number;
  connectionTypes?: ConnectionType[];
  direction?: GetConnectionsForAnnotationParams['direction'];
}

export default function useAnnotationConnections(props: Props) {
  const limit = props?.limit ?? 16;

  const connections = useSuspenseInfiniteQuery({
    queryKey: connectionKeys.forAnnotationInfinite(
      props.url,
      props.exact,
      props.limit,
      props.connectionTypes,
      props.direction,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getConnectionsForAnnotation({
        url: props.url,
        exact: props.exact,
        page: pageParam,
        limit,
        connectionTypes: props.connectionTypes,
        direction: props.direction,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return connections;
}

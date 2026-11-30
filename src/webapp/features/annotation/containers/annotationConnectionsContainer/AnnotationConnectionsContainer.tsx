'use client';

import type { ConnectionWithEndpointsAndCurator } from '@semble/types';
import { Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { TbPlugConnected } from 'react-icons/tb';
import useAnnotationConnections from '@/features/connections/lib/queries/useAnnotationConnections';
import ConnectionItem from '@/features/connections/components/connectionItem/ConnectionItem';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
}

export default function AnnotationConnectionsContainer(props: Props) {
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationConnections({ url: props.url, exact: props.exact });

  const allConnections: ConnectionWithEndpointsAndCurator[] =
    data?.pages.flatMap((page) => page.connections ?? []) ?? [];

  if (error) {
    return <ErrorState message="Could not load connections" />;
  }

  if (!isPending && allConnections.length === 0) {
    return <EmptyState message="No connections" icon={TbPlugConnected} />;
  }

  return (
    <InfiniteScroll
      dataLength={allConnections.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Stack gap={'xs'}>
        {allConnections.map((connection) => (
          <ConnectionItem
            key={connection.connection.id}
            connection={connection}
            direction={'forward'}
          />
        ))}
      </Stack>
    </InfiniteScroll>
  );
}

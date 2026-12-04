'use client';

import { useState } from 'react';
import type {
  ConnectionType,
  ConnectionWithEndpointsAndCurator,
} from '@semble/types';
import { Box, Group, Stack } from '@mantine/core';
import { BiLink } from 'react-icons/bi';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import useAnnotationConnections from '@/features/connections/lib/queries/useAnnotationConnections';
import ConnectionItem from '@/features/connections/components/connectionItem/ConnectionItem';
import { ConnectionFilters } from '@/features/connections/components/connectionFilters/ConnectionFilters';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
}

export default function AnnotationConnectionsContainer(props: Props) {
  const [connectionType, setConnectionType] = useState<ConnectionType | null>(
    null,
  );

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationConnections({
    url: props.url,
    exact: props.exact,
    connectionTypes: connectionType ? [connectionType] : undefined,
  });

  const allConnections: ConnectionWithEndpointsAndCurator[] =
    data?.pages.flatMap((page) => page.connections ?? []) ?? [];

  if (error) {
    return <ErrorState message="Could not load connections" />;
  }

  return (
    <Stack gap={'md'} align="center">
      <Group justify="flex-end" w={'100%'} maw={600}>
        <ConnectionFilters.Root
          connectionType={connectionType}
          onConnectionTypeChange={setConnectionType}
        >
          <ConnectionFilters.ConnectionTypeFilter />
        </ConnectionFilters.Root>
      </Group>

      {!isPending && allConnections.length === 0 ? (
        <EmptyState message="No connections found" icon={BiLink} />
      ) : (
        <InfiniteScroll
          dataLength={allConnections.length}
          hasMore={!!hasNextPage}
          isInitialLoading={isPending}
          isLoading={isFetchingNextPage}
          loadMore={fetchNextPage}
        >
          <Stack gap="xl" mx={'auto'} maw={600} w={'100%'}>
            {allConnections.map((connection) => (
              <Box
                key={connection.connection.id}
                style={{
                  contentVisibility: 'auto',
                  containIntrinsicSize: 'auto 200px',
                }}
              >
                <ConnectionItem connection={connection} direction={'forward'} />
              </Box>
            ))}
          </Stack>
        </InfiniteScroll>
      )}
    </Stack>
  );
}

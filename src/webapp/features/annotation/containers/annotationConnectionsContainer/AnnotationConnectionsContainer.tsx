'use client';

import { Suspense, useState } from 'react';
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
import DirectionToggle from '@/features/connections/components/connectionFilters/DirectionToggle';
import { ConnectionListSkeleton } from '@/features/connections/containers/connectionsContainer/Skeleton.ConnectionsContainer';

type Direction = 'to' | 'from' | 'all';

const apiDirection = {
  to: 'forward',
  from: 'backward',
  all: 'both',
} as const;

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
}

export default function AnnotationConnectionsContainer(props: Props) {
  const [direction, setDirection] = useState<Direction>('all');
  const [connectionType, setConnectionType] = useState<ConnectionType | null>(
    null,
  );

  return (
    <Stack gap={'md'} align="center">
      <Group justify="space-between" w={'100%'} maw={600}>
        <DirectionToggle value={direction} onChange={setDirection} />
        <ConnectionFilters.Root
          connectionType={connectionType}
          onConnectionTypeChange={setConnectionType}
        >
          <ConnectionFilters.ConnectionTypeFilter />
        </ConnectionFilters.Root>
      </Group>

      <Suspense fallback={<ConnectionListSkeleton />}>
        <AnnotationConnectionList
          url={props.url}
          exact={props.exact}
          direction={direction}
          connectionType={connectionType}
        />
      </Suspense>
    </Stack>
  );
}

interface ListProps extends Props {
  direction: Direction;
  connectionType: ConnectionType | null;
}

function AnnotationConnectionList(props: ListProps) {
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
    connectionTypes: props.connectionType ? [props.connectionType] : undefined,
    direction: apiDirection[props.direction],
  });

  const allConnections: ConnectionWithEndpointsAndCurator[] =
    data?.pages.flatMap((page) => page.connections ?? []) ?? [];

  if (error) {
    return <ErrorState message="Could not load connections" />;
  }

  if (!isPending && allConnections.length === 0) {
    return (
      <EmptyState
        message={
          props.direction === 'all'
            ? 'No connections found'
            : `No connections found ${props.direction} this`
        }
        icon={BiLink}
      />
    );
  }

  return (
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
  );
}

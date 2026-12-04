'use client';

import useForwardConnections from '@/features/connections/lib/queries/useForwardConnections';
import useBackwardConnections from '@/features/connections/lib/queries/useBackwardConnections';
import useAllConnections from '@/features/connections/lib/queries/useAllConnections';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Box, Group, Stack, Container } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import ConnectionItem from '@/features/connections/components/connectionItem/ConnectionItem';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiLink } from 'react-icons/bi';
import { useDisclosure } from '@mantine/hooks';
import { ConnectionFilters } from '@/features/connections/components/connectionFilters/ConnectionFilters';
import DirectionToggle from '@/features/connections/components/connectionFilters/DirectionToggle';
import { useState } from 'react';
import {
  ConnectionType,
  ConnectionWithEndpointsAndCurator,
} from '@semble/types';
import { endpointAnchorUrl } from '@/features/connections/lib/connectionEndpoint';
import EditConnectionModal from '@/features/connections/components/editConnectionModal/EditConnectionModal';

type Direction = 'to' | 'from' | 'all';

interface Props {
  url: string;
}

export default function ConnectionsContainer(props: Props) {
  const [modalOpened, { open: openModal, close: closeModal }] =
    useDisclosure(false);

  const [direction, setDirection] = useState<Direction>('all');
  const [connectionType, setConnectionType] = useState<ConnectionType | null>(
    null,
  );
  const [connectionToEdit, setConnectionToEdit] = useState<{
    connection: ConnectionWithEndpointsAndCurator['connection'];
    targetUrl: string;
  } | null>(null);

  const handleOpenEditModal = (
    connection: ConnectionWithEndpointsAndCurator['connection'],
    targetUrl: string,
  ) => {
    setConnectionToEdit({ connection, targetUrl });
    openModal();
  };

  const handleCloseModal = () => {
    setConnectionToEdit(null);
    closeModal();
  };

  const connectionTypes = connectionType ? [connectionType] : undefined;

  const {
    data: forwardData,
    error: forwardError,
    fetchNextPage: fetchNextForward,
    hasNextPage: hasNextForward,
    isFetchingNextPage: isFetchingNextForward,
    isPending: isPendingForward,
  } = useForwardConnections({
    url: props.url,
    connectionTypes,
  });

  const {
    data: backwardData,
    error: backwardError,
    fetchNextPage: fetchNextBackward,
    hasNextPage: hasNextBackward,
    isFetchingNextPage: isFetchingNextBackward,
    isPending: isPendingBackward,
  } = useBackwardConnections({
    url: props.url,
    connectionTypes,
  });

  const {
    data: allData,
    error: allError,
    fetchNextPage: fetchNextAll,
    hasNextPage: hasNextAll,
    isFetchingNextPage: isFetchingNextAll,
    isPending: isPendingAll,
  } = useAllConnections({
    url: props.url,
    connectionTypes,
  });

  const allForwardConnections =
    forwardData?.pages.flatMap((page) => page.connections ?? []) ?? [];
  const allBackwardConnections =
    backwardData?.pages.flatMap((page) => page.connections ?? []) ?? [];
  const allConnections =
    allData?.pages.flatMap((page) => page.connections ?? []) ?? [];

  const emptyMessage =
    direction === 'all'
      ? 'No connections found'
      : `No connections found ${direction} this`;

  if (forwardError || backwardError || allError) {
    return (
      <Container p="xs" size="xl">
        <ErrorState message="Could not load connections" />
      </Container>
    );
  }

  const connections =
    direction === 'to'
      ? allForwardConnections
      : direction === 'from'
        ? allBackwardConnections
        : allConnections;
  const fetchNextPage =
    direction === 'to'
      ? fetchNextForward
      : direction === 'from'
        ? fetchNextBackward
        : fetchNextAll;
  const hasNextPage =
    direction === 'to'
      ? hasNextForward
      : direction === 'from'
        ? hasNextBackward
        : hasNextAll;
  const isFetchingNextPage =
    direction === 'to'
      ? isFetchingNextForward
      : direction === 'from'
        ? isFetchingNextBackward
        : isFetchingNextAll;
  const isPending =
    direction === 'to'
      ? isPendingForward
      : direction === 'from'
        ? isPendingBackward
        : isPendingAll;

  return (
    <>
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

        {connections.length === 0 && !isPending ? (
          <EmptyState message={emptyMessage} icon={BiLink} />
        ) : (
          <InfiniteScroll
            dataLength={connections.length}
            hasMore={!!hasNextPage}
            isInitialLoading={isPending}
            isLoading={isFetchingNextPage}
            loadMore={fetchNextPage}
          >
            <Stack gap="xl" mx={'auto'} maw={600} w={'100%'}>
              {connections.map((connection, index) => {
                // CARD endpoints anchor to their annotation card's URL, which
                // may be this page
                const sourceAnchor = endpointAnchorUrl(connection.source);
                const targetAnchor = endpointAnchorUrl(connection.target);
                // The connection hangs off a passage on this page rather than
                // the URL itself: show both endpoints — the passage and what
                // it connects to — like the profile connections view. Also
                // covers a passage connected to this page itself.
                const anchoredViaAnnotation =
                  (sourceAnchor === props.url && 'card' in connection.source) ||
                  (targetAnchor === props.url && 'card' in connection.target);
                let isForward =
                  direction === 'all'
                    ? sourceAnchor === props.url
                    : direction === 'to';
                // A passage on this page connected to the page itself: both
                // ends anchor here, and the URL side would just re-show this
                // page's card — treat the annotation side as this page's end
                if (
                  direction === 'all' &&
                  sourceAnchor === props.url &&
                  targetAnchor === props.url
                ) {
                  isForward = 'card' in connection.target;
                }
                const connectionDirection = isForward ? 'forward' : 'backward';
                const targetUrl = isForward ? targetAnchor : sourceAnchor;

                return (
                  <Box
                    key={`${direction}-${index}`}
                    style={{
                      contentVisibility: 'auto',
                      containIntrinsicSize: 'auto 200px',
                    }}
                  >
                    <ConnectionItem
                      connection={connection}
                      direction={connectionDirection}
                      showBothEndpoints={anchoredViaAnnotation}
                      onEdit={() => {
                        handleOpenEditModal(connection.connection, targetUrl);
                      }}
                    />
                  </Box>
                );
              })}
            </Stack>
          </InfiniteScroll>
        )}
      </Stack>

      <EditConnectionModal
        isOpen={modalOpened}
        onClose={handleCloseModal}
        sourceUrl={props.url}
        targetUrl={connectionToEdit?.targetUrl}
        connection={connectionToEdit?.connection}
      />
    </>
  );
}

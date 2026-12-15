'use client';

import useUserConnections from '@/features/connections/lib/queries/useUserConnections';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid, Group, Stack } from '@mantine/core';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiLink } from 'react-icons/bi';
import { useDisclosure } from '@mantine/hooks';
import EditConnectionModal from '@/features/connections/components/editConnectionModal/EditConnectionModal';
import { ConnectionFilters } from '@/features/connections/components/connectionFilters/ConnectionFilters';
import { useState } from 'react';
import { ConnectionType, ConnectionWithEndpoints, User } from '@semble/types';
import ProfileConnectionItem from '@/features/connections/components/profileConnectionItem/ProfileConnectionItem';
import useProfile from '../../lib/queries/useProfile';

interface Props {
  identifier: string;
}

export default function ProfileConnectionsContainer(props: Props) {
  const { data: profile } = useProfile({ didOrHandle: props.identifier });

  const [modalOpened, { open: openModal, close: closeModal }] =
    useDisclosure(false);

  const [connectionType, setConnectionType] = useState<ConnectionType | null>(
    null,
  );
  const [connectionToEdit, setConnectionToEdit] = useState<{
    connection: ConnectionWithEndpoints['connection'] & {
      curator: User;
    };
    sourceUrl: string;
    targetUrl: string;
  } | null>(null);

  // CARD endpoints resolve to their annotation card's URL for the edit form
  const endpointUrl = (endpoint: ConnectionWithEndpoints['source']) =>
    endpoint.type === 'URL' ? endpoint.url : endpoint.card.url;

  const handleOpenEditModal = (connection: ConnectionWithEndpoints) => {
    setConnectionToEdit({
      connection: {
        ...connection.connection,
        curator: profile,
      },
      sourceUrl: endpointUrl(connection.source),
      targetUrl: endpointUrl(connection.target),
    });
    openModal();
  };

  const handleCloseModal = () => {
    setConnectionToEdit(null);
    closeModal();
  };

  const connectionTypes = connectionType ? [connectionType] : undefined;

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useUserConnections({
    identifier: props.identifier,
    connectionTypes,
  });

  const allConnections =
    data?.pages.flatMap((page) => page.connections ?? []) ?? [];

  if (error) {
    return <EmptyState message="Error loading connections" icon={BiLink} />;
  }

  return (
    <>
      <Stack gap={'md'} align="center">
        <Group justify="flex-start" w={'100%'} maw={700}>
          <ConnectionFilters.Root
            connectionType={connectionType}
            onConnectionTypeChange={setConnectionType}
          >
            <ConnectionFilters.ConnectionTypeFilter />
          </ConnectionFilters.Root>
        </Group>

        {allConnections.length === 0 && !isPending ? (
          <EmptyState message="No connections found" icon={BiLink} />
        ) : (
          <InfiniteScroll
            dataLength={allConnections.length}
            hasMore={!!hasNextPage}
            isInitialLoading={isPending}
            isLoading={isFetchingNextPage}
            loadMore={fetchNextPage}
          >
            <Grid gap="xl" mx={'auto'} maw={700} w={'100%'}>
              {allConnections.map((connection, index) => (
                <Grid.Col key={`connection-${index}`} span={12}>
                  <ProfileConnectionItem
                    connection={connection}
                    curator={profile}
                    onEdit={() => handleOpenEditModal(connection)}
                  />
                </Grid.Col>
              ))}
            </Grid>
          </InfiniteScroll>
        )}
      </Stack>

      <EditConnectionModal
        isOpen={modalOpened}
        onClose={handleCloseModal}
        sourceUrl={connectionToEdit?.sourceUrl ?? ''}
        targetUrl={connectionToEdit?.targetUrl}
        connection={connectionToEdit?.connection}
      />
    </>
  );
}

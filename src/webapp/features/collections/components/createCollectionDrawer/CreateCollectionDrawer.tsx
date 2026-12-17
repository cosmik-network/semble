'use client';

import { Collection, CollectionAccessType } from '@semble/types';
import { Container, Drawer } from '@mantine/core';
import { DEFAULT_OVERLAY_PROPS } from '@/styles/overlays';
import CreateCollectionForm from './CreateCollectionForm';
import type { CardSaveAnalyticsContext } from '@/features/analytics/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialName?: string;
  initialDescription?: string;
  initialAccessType?: CollectionAccessType;
  onCreate?: (collection: Collection) => void;
  // Fires with the server's id, without waiting for the collection lists
  onCreatedId?: (collectionId: string) => void;
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function CreateCollectionDrawer(props: Props) {
  return (
    <Drawer
      opened={props.isOpen}
      onClose={props.onClose}
      withCloseButton={false}
      size={'31rem'}
      padding={'sm'}
      position="bottom"
      zIndex={204}
      overlayProps={{ ...DEFAULT_OVERLAY_PROPS, zIndex: 203 }}
    >
      <Drawer.Header>
        <Drawer.Title fz={'xl'} fw={600} mx={'auto'}>
          New Collection
        </Drawer.Title>
      </Drawer.Header>

      <Container size={'sm'} p={0}>
        <CreateCollectionForm
          onClose={props.onClose}
          initialName={props.initialName}
          initialDescription={props.initialDescription}
          initialAccessType={props.initialAccessType}
          onCreate={props.onCreate}
          onCreatedId={props.onCreatedId}
          analyticsContext={props.analyticsContext}
        />
      </Container>
    </Drawer>
  );
}

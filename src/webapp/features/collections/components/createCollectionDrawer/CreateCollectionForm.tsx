'use client';

import { Collection, CollectionAccessType } from '@semble/types';
import { Button, Group, Stack, Textarea, TextInput } from '@mantine/core';
import CollectionAccessControl from '@/features/collections/components/collectionAccessControl/CollectionAccessControl';
import { useForm } from '@mantine/form';
import useCreateCollection from '../../lib/mutations/useCreateCollection';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { collectionKeys } from '../../lib/collectionKeys';
import { BsExclamation } from 'react-icons/bs';
import type { CardSaveAnalyticsContext } from '@/features/analytics/types';
import NoteTextarea from '@/components/input/noteTextarea/NoteTextarea';

interface Props {
  onClose: () => void;
  initialName?: string;
  initialDescription?: string;
  initialAccessType?: CollectionAccessType;
  onCreate?: (collection: Collection) => void;
  // Fires with the server's id, without waiting for the collection lists
  onCreatedId?: (collectionId: string) => void;
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function CreateCollectionForm(props: Props) {
  const createCollection = useCreateCollection(props.analyticsContext);
  const queryClient = useQueryClient();
  const form = useForm({
    initialValues: {
      name: props.initialName ?? '',
      description: props.initialDescription ?? '',
      accessType: props.initialAccessType ?? CollectionAccessType.CLOSED,
    },
  });

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    createCollection.mutate(
      {
        name: form.getValues().name,
        description: form.getValues().description,
        accessType: form.getValues().accessType,
      },
      {
        onSuccess: async (data) => {
          if (data?.collectionId) props.onCreatedId?.(data.collectionId);
          if (data?.collectionId && props.onCreate) {
            // Wait for the query to refetch and get the new collection
            await queryClient.refetchQueries({
              queryKey: collectionKeys.mine(),
            });

            // Find the newly created collection from the cache
            const queryState = queryClient.getQueryState<{
              pages: Array<{ collections: Collection[] }>;
            }>(collectionKeys.mine());

            // Look through all pages to find the collection
            const newCollection = queryState?.data?.pages
              .flatMap((page) => page.collections ?? [])
              .find((col) => col.id === data.collectionId);

            if (newCollection) {
              props.onCreate(newCollection);
            }
          }
          props.onClose();
        },
        onError: () => {
          notifications.show({
            message: 'Could not create collection',
            color: 'red',
            title: 'Error',
            position: 'top-center',
            loading: false,
            autoClose: false,
            withCloseButton: true,
            icon: <BsExclamation />,
          });
        },
        onSettled: () => {
          form.reset();
        },
      },
    );
  };

  return (
    <form onSubmit={handleCreateCollection}>
      <Stack gap={'xl'}>
        <TextInput
          id="name"
          label="Name"
          type="text"
          placeholder="Collection name"
          variant="filled"
          size="md"
          required
          maxLength={100}
          key={form.key('name')}
          {...form.getInputProps('name')}
        />

        <NoteTextarea
          id="description"
          label="Description"
          placeholder="Describe what this collection is about"
          variant="filled"
          size="md"
          rows={3}
          maxLength={500}
          value={form.values.description}
          onValueChange={(v) => form.setFieldValue('description', v)}
        />

        <CollectionAccessControl
          value={form.values.accessType}
          onChange={(v) => form.setFieldValue('accessType', v)}
        />

        <Group justify="space-between" gap={'xs'} grow>
          <Button
            variant="light"
            size="md"
            color={'gray'}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="md" loading={createCollection.isPending}>
            Create
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

'use client';

import type { Collection, TextQuoteSelector } from '@semble/types';
import { DEFAULT_OVERLAY_PROPS } from '@/styles/overlays';
import { Blockquote, Button, Modal, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { notifications } from '@mantine/notifications';
import { BsCheck, BsExclamation } from 'react-icons/bs';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import CardNoteEditor from '@/features/cards/components/cardNoteEditor/CardNoteEditor';
import CollectionSelector from '@/features/collections/components/collectionSelector/CollectionSelector';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';

interface Props {
  opened: boolean;
  onClose: () => void;
  url: string;
  selector: TextQuoteSelector;
  pageTitle?: string;
  /** Above the reader Drawer's own stacking context */
  zIndex?: number;
}

export default function AddAnnotationToModal(props: Props) {
  const addAnnotation = useAddAnnotation();
  const [note, setNote] = useState<string | undefined>(undefined);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [selectedCollections, setSelectedCollections] = useState<Collection[]>(
    [],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedNote = note?.trimEnd() === '' ? undefined : note?.trimEnd();

    const notificationId = `add-annotation-${Date.now()}`;
    notifications.show({
      id: notificationId,
      loading: true,
      title: 'Saving annotation...',
      message: 'Please wait',
      position: 'top-center',
      autoClose: false,
      withCloseButton: false,
    });

    props.onClose();

    // mutateAsync, not mutate: the parent unmounts this modal on close
    // (pendingSelector is cleared), and callbacks passed to mutate die with
    // the observer on unmount — the loading toast would never update.
    // Promise callbacks fire regardless.
    addAnnotation
      .mutateAsync({
        url: props.url,
        selectors: [props.selector],
        note: trimmedNote,
        collectionIds: selectedCollections.map((c) => c.id),
      })
      .then(() => {
        notifications.update({
          id: notificationId,
          color: 'green',
          title: null,
          message: 'Annotation saved',
          position: 'top-center',
          loading: false,
          autoClose: 5000,
          icon: <BsCheck />,
        });
      })
      .catch(() => {
        notifications.update({
          id: notificationId,
          color: 'red',
          title: 'Error',
          message: 'Could not save annotation',
          position: 'top-center',
          loading: false,
          autoClose: 5000,
          withCloseButton: true,
          icon: <BsExclamation />,
        });
      });
  };

  return (
    <Modal
      opened={props.opened}
      onClose={props.onClose}
      title="Save annotation"
      zIndex={props.zIndex}
      overlayProps={
        props.zIndex
          ? { ...DEFAULT_OVERLAY_PROPS, zIndex: props.zIndex - 1 }
          : DEFAULT_OVERLAY_PROPS
      }
      centered
      onClick={(e) => e.stopPropagation()}
    >
      <Stack justify="space-between" gap={'md'}>
        <Stack gap={'xs'}>
          <Blockquote
            color="blue"
            iconSize={24}
            styles={{ root: { marginTop: 0 } }}
          >
            <Text size="sm" fs="italic" lineClamp={4}>
              {props.selector.exact}
            </Text>
            {props.pageTitle && (
              <Text size="xs" c="dimmed" mt={4}>
                {props.pageTitle}
              </Text>
            )}
          </Blockquote>

          {isEditingNote ? (
            <CardNoteEditor
              note={note}
              onChange={setNote}
              // New annotation — there is no saved note to delete
              onDeleted={props.onClose}
              onCancel={() => setIsEditingNote(false)}
            />
          ) : (
            <Button
              variant="light"
              size="xs"
              color="gray"
              leftSection={<MdOutlineStickyNote2 />}
              onClick={() => setIsEditingNote(true)}
            >
              {note ? 'Edit note' : 'Add note'}
            </Button>
          )}
        </Stack>

        <CollectionSelector
          isOpen={props.opened}
          url={props.url}
          onClose={props.onClose}
          onCancel={props.onClose}
          onSave={handleSubmit}
          isSaving={addAnnotation.isPending}
          selectedCollections={selectedCollections}
          onSelectedCollectionsChange={setSelectedCollections}
        />
      </Stack>
    </Modal>
  );
}

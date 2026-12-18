'use client';

import type { Collection } from '@semble/types';
import type { AnnotationDisplay } from '../../lib/annotation';
import { DEFAULT_OVERLAY_PROPS } from '@/styles/overlays';
import { Box, Button, Card, Group, Modal, Stack } from '@mantine/core';
import { Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { notifications } from '@mantine/notifications';
import { BsCheck, BsExclamation } from 'react-icons/bs';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import { getSembleHref } from '@/lib/utils/link';
import CardNoteEditor from '../cardNoteEditor/CardNoteEditor';
import AnnotationPassage from '../annotationPassage/AnnotationPassage';
import AnnotationSource from '../annotationSource/AnnotationSource';
import AnnotationSourceRow from '../annotationSource/AnnotationSourceRow';
import AnnotationSourceSkeleton from '../annotationSource/Skeleton.AnnotationSource';
import CollectionSelector from '@/features/collections/components/collectionSelector/CollectionSelector';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import useUpdateAnnotationAssociations from '@/features/cards/lib/mutations/useUpdateAnnotationAssociations';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { useAnnotationStatus } from '@/features/cards/lib/queries/useUrlStatus';
import { annotationQuote } from '@/features/cards/lib/annotation';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** A full annotation card, or a passage-level view (no note/author) */
  annotation: AnnotationDisplay;
  /** The card the viewer arrived through (page-level via param) */
  viaCardId?: string;
  /** Which of the viewer's cards on the passage to update, when they have
   * several; otherwise the one they updated last */
  card?: { id: string; note?: string };
  zIndex?: number;
}

/**
 * The collect flow for an annotation card viewed on a profile or collection:
 * when the viewer has not saved the passage it adds it to their library
 * (addAnnotationToLibrary); when they have, it updates their card's note and
 * collections (updateAnnotationAssociations) — the same split AddCardToModal
 * makes for URL cards.
 */
export default function SaveAnnotationModal(props: Props) {
  const addAnnotation = useAddAnnotation();
  const updateAnnotation = useUpdateAnnotationAssociations();
  const removeCard = useRemoveCardFromLibrary();

  const quote = annotationQuote(props.annotation);
  const cardStatus = useAnnotationStatus({
    url: props.annotation.url,
    exact: quote,
  });

  const myCard = props.card ?? cardStatus.data?.card;

  // The viewer's own note for this passage, whoever's card opened the modal.
  // The status query resolves after mount, so the editor's value is an
  // override on top of it rather than state seeded from it.
  const savedNote = myCard?.note;
  const [noteOverride, setNoteOverride] = useState<string | undefined>();
  const note = noteOverride ?? savedNote;
  const setNote = setNoteOverride;
  const [isEditingNote, setIsEditingNote] = useState(false);

  const collectionsWithCard = cardStatus.data?.collections ?? [];

  // null = untouched: mirror the card's collections until the user edits
  const [selectedOverride, setSelectedOverride] = useState<Collection[] | null>(
    null,
  );
  const selectedCollections = selectedOverride ?? collectionsWithCard;

  // The modal stays mounted between openings, so each starts from what's saved
  const resetEdits = () => {
    setNoteOverride(undefined);
    setIsEditingNote(false);
    setSelectedOverride(null);
  };

  const isSaving = addAnnotation.isPending || updateAnnotation.isPending;

  const handleDeleteCard = () => {
    const cardId = myCard?.id;
    if (!cardId) return;

    removeCard.mutate(cardId, {
      onError: () => {
        notifications.show({
          message: 'Could not delete annotation',
          color: 'red',
          autoClose: 5000,
          withCloseButton: true,
          position: 'top-center',
          icon: <BsExclamation />,
        });
      },
      onSettled: () => {
        props.onClose();
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedNote = note?.trimEnd() === '' ? undefined : note?.trimEnd();

    const addedCollections = selectedCollections.filter(
      (c) => !collectionsWithCard.some((original) => original.id === c.id),
    );
    const removedCollections = collectionsWithCard.filter(
      (c) => !selectedCollections.some((selected) => selected.id === c.id),
    );

    const hasNoteChanged = !!trimmedNote && trimmedNote !== savedNote;
    const hasAdded = addedCollections.length > 0;
    const hasRemoved = removedCollections.length > 0;

    // no change, close modal
    if (myCard && !hasNoteChanged && !hasAdded && !hasRemoved) {
      props.onClose();
      return;
    }

    const notificationId = `save-annotation-${Date.now()}`;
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

    // passage not yet in the viewer's library — save it
    if (!myCard) {
      // mutateAsync, not mutate: per-call callbacks are dropped if this
      // unmounts mid-request, which would leave the notification loading
      addAnnotation
        .mutateAsync({
          url: props.annotation.url,
          selectors: props.annotation.selectors,
          note: trimmedNote,
          collectionIds: selectedCollections.map((c) => c.id),
          // Collecting someone else's annotation — record the source card so
          // the author gets USER_ADDED_YOUR_CARD (mirrors URL card collects).
          // The page-level via param wins when the viewer arrived through a
          // specific card; otherwise credit the displayed card.
          viaCardId: props.viaCardId ?? props.annotation.id,
        })
        .then(() =>
          notifications.update({
            id: notificationId,
            color: 'green',
            title: null,
            message: 'Annotation saved',
            position: 'top-center',
            loading: false,
            autoClose: 5000,
            icon: <BsCheck />,
          }),
        )
        .catch(() =>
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
          }),
        );
      return;
    }

    // already saved — update the viewer's card's associations
    const updateData: {
      cardId: string;
      note?: string;
      addToCollectionIds?: string[];
      removeFromCollectionIds?: string[];
    } = { cardId: myCard.id };

    if (hasNoteChanged) updateData.note = trimmedNote;
    if (hasAdded)
      updateData.addToCollectionIds = addedCollections.map((c) => c.id);
    if (hasRemoved)
      updateData.removeFromCollectionIds = removedCollections.map((c) => c.id);

    updateAnnotation.mutate(
      { ...updateData, notificationId },
      {
        onError: () => {
          notifications.update({
            id: notificationId,
            color: 'red',
            title: 'Error',
            message: 'Could not update annotation',
            position: 'top-center',
            loading: false,
            autoClose: 5000,
            withCloseButton: true,
            icon: <BsExclamation />,
          });
        },
      },
    );
  };

  const sourceHref = getSembleHref(props.annotation.url, {
    viaCardId: props.annotation.id,
  });

  return (
    <Modal
      opened={props.isOpen}
      onClose={props.onClose}
      onExitTransitionEnd={resetEdits}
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
      <Stack gap={'md'}>
        <Card withBorder component="article" p={'xs'} radius={'lg'}>
          <Stack gap={'xs'}>
            {quote && <AnnotationPassage quote={quote} lineClamp={2} />}
            <Group gap={'sm'} wrap="nowrap" justify="space-between">
              <ErrorBoundary
                fallback={
                  <AnnotationSourceRow
                    url={props.annotation.url}
                    href={sourceHref}
                  />
                }
              >
                <Suspense fallback={<AnnotationSourceSkeleton />}>
                  <AnnotationSource
                    url={props.annotation.url}
                    href={sourceHref}
                  />
                </Suspense>
              </ErrorBoundary>
              {!isEditingNote && (
                <Box style={{ flexShrink: 0 }}>
                  <Button
                    variant="light"
                    size="xs"
                    color="gray"
                    leftSection={<MdOutlineStickyNote2 />}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingNote(true);
                    }}
                  >
                    {savedNote ? 'Edit note' : 'Add note'}
                  </Button>
                </Box>
              )}
            </Group>
            {isEditingNote && (
              <CardNoteEditor
                note={note}
                onChange={setNote}
                // Annotations carry their note as plain text — no note entity
                // to delete
                onDeleted={props.onClose}
                onCancel={() => {
                  setNote(savedNote);
                  setIsEditingNote(false);
                }}
              />
            )}
          </Stack>
        </Card>

        <CollectionSelector
          isOpen={props.isOpen}
          url={props.annotation.url}
          onClose={props.onClose}
          onCancel={() => {
            props.onClose();
            setSelectedOverride(null);
          }}
          onSave={handleSubmit}
          isSaving={isSaving}
          onDeleteCard={myCard ? handleDeleteCard : undefined}
          isDeletingCard={removeCard.isPending}
          selectedCollections={selectedCollections}
          onSelectedCollectionsChange={setSelectedOverride}
        />
      </Stack>
    </Modal>
  );
}

'use client';

import {
  Button,
  Checkbox,
  Group,
  Stack,
  Text,
  VisuallyHidden,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, useId } from 'react';
import { BsExclamation } from 'react-icons/bs';
import NoteTextarea from '@/components/input/noteTextarea/NoteTextarea';
import { MAX_NOTE_LENGTH } from '@/features/cards/components/cardNoteEditor/CardNoteEditor';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getCardFromMyLibrary } from '@/features/cards/lib/dal';
import type { AnnotationDisplay } from '@/features/cards/lib/annotation';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import useAddCard from '@/features/cards/lib/mutations/useAddCard';
import useUpdateAnnotationAssociations from '@/features/cards/lib/mutations/useUpdateAnnotationAssociations';

interface Props {
  url: string;
  /** The viewer's card, once they have one on the passage */
  annotationCardId?: string;
  /** Without a card, saves this passage along with the note */
  unsavedAnnotation?: AnnotationDisplay;
  /** Editing an existing note */
  initialNote?: string;
  onClose: () => void;
}

export default function AnnotationNoteForm(props: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const noteId = useId();
  const remainingId = useId();
  const [note, setNote] = useState(props.initialNote ?? '');
  const isEditing = props.initialNote !== undefined;
  const [saveUrl, setSaveUrl] = useState(false);

  const libraryStatus = useQuery({
    queryKey: cardKeys.byUrl(props.url),
    queryFn: () => getCardFromMyLibrary(props.url),
  });
  const updateAnnotation = useUpdateAnnotationAssociations();
  const addAnnotation = useAddAnnotation();
  const addCard = useAddCard();

  const isSubmitting =
    updateAnnotation.isPending || addAnnotation.isPending || addCard.isPending;

  // Not autoFocus, which scrolls to where the form is before its popover has
  // been placed
  useEffect(() => {
    formRef.current?.querySelector('textarea')?.focus({ preventScroll: true });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = note.trim();
    // One at a time, so a retry after a partial failure skips what landed
    try {
      if (saveUrl) {
        await addCard.mutateAsync({ url: props.url });
        setSaveUrl(false);
      }
      if (!props.annotationCardId) {
        if (props.unsavedAnnotation) {
          await addAnnotation.mutateAsync({
            url: props.url,
            selectors: props.unsavedAnnotation.selectors,
            note: trimmedNote || undefined,
            // Credits whoever's card it came from, as the save modal does
            viaCardId: props.unsavedAnnotation.id,
          });
        }
      } else if (trimmedNote !== (props.initialNote?.trim() ?? '')) {
        await updateAnnotation.mutateAsync({
          cardId: props.annotationCardId,
          note: trimmedNote,
        });
      }
      props.onClose();
    } catch {
      notifications.show({
        color: 'red',
        message: 'Could not save your note',
        position: 'top-center',
        autoClose: 5000,
        withCloseButton: true,
        icon: <BsExclamation />,
      });
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      aria-label={isEditing ? 'Edit note' : 'Add a note to this annotation'}
    >
      <Stack gap="sm" w={340} maw="min(100%, calc(100vw - 2rem))">
        <Text component="label" htmlFor={noteId} size="sm" fw={600}>
          {isEditing ? 'Edit note' : 'Add a note'}
        </Text>

        <NoteTextarea
          id={noteId}
          variant="filled"
          rows={3}
          // For the popover's focus trap
          data-autofocus
          maxLength={MAX_NOTE_LENGTH}
          placeholder="What stood out to you?"
          value={note}
          onValueChange={setNote}
          aria-describedby={remainingId}
          bottomSection={
            <Text inherit ml="auto" aria-hidden>
              {note.length} / {MAX_NOTE_LENGTH}
            </Text>
          }
        />
        {!props.annotationCardId && (
          <Text size="xs" c="dimmed">
            This also saves the annotation to your library.
          </Text>
        )}
        <VisuallyHidden id={remainingId} aria-live="polite">
          {`${MAX_NOTE_LENGTH - note.length} characters remaining`}
        </VisuallyHidden>

        {libraryStatus.data && !libraryStatus.data.card && (
          <Checkbox
            size="xs"
            label="Also save this page to my library"
            checked={saveUrl}
            onChange={(e) => setSaveUrl(e.currentTarget.checked)}
          />
        )}

        <Group justify="flex-end" gap="xs">
          <Button variant="light" color="gray" onClick={props.onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Save
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

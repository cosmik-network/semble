'use client';

import { useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Anchor,
  Avatar,
  Button,
  Group,
  Spoiler,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { BsExclamation } from 'react-icons/bs';
import { LuPencil, LuTrash2 } from 'react-icons/lu';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import type { GetLibrariesForAnnotationResponse, User } from '@semble/types';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { getRelativeTime } from '@/lib/utils/time';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import { useCloseReader } from '../ReaderShell/ReaderShell';
import styles from './AnnotatorThread.module.css';

type Annotator = GetLibrariesForAnnotationResponse['libraries'][number];

// Four lines of sm text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 14 * 1.45;

const avatarSrc = (user: User) =>
  user.avatarUrl?.replace('avatar', 'avatar_thumbnail');

function ProfileLink(props: { user: User }) {
  const closeReader = useCloseReader();
  return (
    <Anchor
      href={`/profile/${props.user.handle}`}
      inherit
      fw={600}
      c="bright"
      onClick={closeReader}
    >
      {props.user.name || `@${props.user.handle}`}
    </Anchor>
  );
}

interface RowProps {
  entry: Annotator;
  isMine?: boolean;
  end?: ReactNode;
  hideNote?: boolean;
  children?: ReactNode;
}

function AnnotatorRow(props: RowProps) {
  const { user, card } = props.entry;

  return (
    <Group gap={8} wrap="nowrap" align="flex-start" className={styles.item}>
      <Avatar src={avatarSrc(user)} alt="" size={28} />
      <Stack gap={4} flex={1} miw={0}>
        <Group gap="xs" wrap="nowrap" justify="space-between" mih={28}>
          <Text size="sm" c="dimmed" lineClamp={1} miw={0}>
            {props.isMine ? (
              <Text span inherit fw={600} c="bright">
                You
              </Text>
            ) : (
              <ProfileLink user={user} />
            )}
            {' · '}
            {getRelativeTime(card.createdAt)}
          </Text>
          {props.end}
        </Group>
        {card.note && !props.hideNote && <Note text={card.note} />}
        {props.children}
      </Stack>
    </Group>
  );
}

function Note(props: { text: string }) {
  return (
    <Spoiler
      maxHeight={CLAMPED_HEIGHT}
      showLabel="Read more"
      hideLabel="See less"
      classNames={{
        root: styles.root,
        content: styles.content,
        control: styles.control,
      }}
    >
      <RichTextRenderer
        text={props.text}
        textProps={{ size: 'sm', c: 'bright' }}
      />
    </Spoiler>
  );
}

interface MyAnnotationProps {
  entry: Annotator;
  url: string;
  onRemoved?: () => void;
}

function MyAnnotation(props: MyAnnotationProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const removeAnnotation = useRemoveCardFromLibrary();
  const note = props.entry.card.note;

  const remove = () =>
    removeAnnotation.mutate(props.entry.card.id, {
      onSuccess: () => props.onRemoved?.(),
      onError: () =>
        notifications.show({
          color: 'red',
          message: 'Could not remove annotation',
          position: 'top-center',
          autoClose: 5000,
          withCloseButton: true,
          icon: <BsExclamation />,
        }),
    });

  // Hidden until the list refetches without it
  if (removeAnnotation.isSuccess) return null;

  const noteLabel = note ? 'Edit note' : 'Add a note';

  return (
    <AnnotatorRow
      entry={props.entry}
      isMine
      hideNote={isEditing}
      end={
        !isConfirmingRemove && (
          <Group gap={4} wrap="nowrap" style={{ flex: 'none' }}>
            <Tooltip label={noteLabel} withArrow>
              <ActionIcon
                variant={isEditing ? 'light' : 'subtle'}
                color="gray"
                radius="xl"
                aria-label={noteLabel}
                aria-expanded={isEditing}
                onClick={() => setIsEditing(!isEditing)}
              >
                {note ? (
                  <LuPencil size={16} />
                ) : (
                  <MdOutlineStickyNote2 size={16} />
                )}
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Remove annotation" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                radius="xl"
                aria-label="Remove annotation"
                onClick={() => {
                  setIsEditing(false);
                  setIsConfirmingRemove(true);
                }}
              >
                <LuTrash2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        )
      }
    >
      {isConfirmingRemove && (
        <Group justify="space-between" gap="xs">
          <Stack gap={0} miw={0}>
            <Text size="sm" fw={500} c="red">
              Remove annotation?
            </Text>
            {note && (
              <Text size="xs" c="dimmed">
                Your note goes with it.
              </Text>
            )}
          </Stack>
          <Group gap="xs" wrap="nowrap">
            <Button
              variant="light"
              color="gray"
              size="xs"
              autoFocus
              disabled={removeAnnotation.isPending}
              onClick={() => setIsConfirmingRemove(false)}
            >
              Cancel
            </Button>
            <Button
              color="red"
              size="xs"
              loading={removeAnnotation.isPending}
              onClick={remove}
            >
              Remove
            </Button>
          </Group>
        </Group>
      )}
      {isEditing && (
        <AnnotationNoteForm
          url={props.url}
          annotationCardId={props.entry.card.id}
          initialNote={note}
          onClose={() => setIsEditing(false)}
        />
      )}
    </AnnotatorRow>
  );
}

interface Props {
  entries: Annotator[];
  myId?: string;
  url: string;
  onLastRemoved?: () => void;
  hasMore: boolean;
  onMore: () => void;
  isLoadingMore: boolean;
}

export default function AnnotatorThread(props: Props) {
  const isLast = props.entries.length === 1 && !props.hasMore;

  return (
    <Stack gap="md">
      <Stack gap={8}>
        {props.entries.map((entry) =>
          entry.user.id === props.myId ? (
            <MyAnnotation
              key={entry.card.id}
              entry={entry}
              url={props.url}
              onRemoved={isLast ? props.onLastRemoved : undefined}
            />
          ) : (
            <AnnotatorRow key={entry.card.id} entry={entry} />
          ),
        )}
      </Stack>

      {props.hasMore && (
        <Button
          variant="subtle"
          color="gray"
          size="compact-xs"
          w="fit-content"
          loading={props.isLoadingMore}
          onClick={props.onMore}
        >
          Show more
        </Button>
      )}
    </Stack>
  );
}

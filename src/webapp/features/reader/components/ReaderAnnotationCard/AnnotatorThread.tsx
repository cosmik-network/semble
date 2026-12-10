'use client';

import { useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Avatar,
  Button,
  Group,
  Spoiler,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { LuPencil, LuTrash2 } from 'react-icons/lu';
import type { GetLibrariesForAnnotationResponse, User } from '@semble/types';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import { getRelativeTime } from '@/lib/utils/time';
import styles from './AnnotatorThread.module.css';

export type Annotator = GetLibrariesForAnnotationResponse['libraries'][number];

const SHOWN = 2;
// Four lines of sm text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 14 * 1.55;

const displayName = (user: User) => user.name || `@${user.handle}`;

const avatarSrc = (user: User) =>
  user.avatarUrl?.replace('avatar', 'avatar_thumbnail');

interface Props {
  /** Yours first, then everyone else */
  people: Annotator[];
  total: number;
  myId?: string;
  onEdit: () => void;
  onRemove: () => void;
  isRemoving: boolean;
  /** Save, connect and more */
  actions: ReactNode;
}

/** One row per person who annotated a passage, with their note */
export default function AnnotatorThread(props: Props) {
  const [showAll, setShowAll] = useState(false);
  // Remove asks in the row first, like the save modal's delete
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const withNotes = props.people.filter((entry) => entry.card.note);
  const mine = props.people.find((entry) => entry.user.id === props.myId);
  // Your row always shows, for its edit and remove; with no notes at all,
  // the first person stands in
  const rows = withNotes.length
    ? mine && !mine.card.note
      ? [mine, ...withNotes]
      : withNotes
    : props.people.slice(0, 1);
  const shown = showAll ? rows : rows.slice(0, SHOWN);
  const hidden = rows.length - shown.length;
  const quiet = props.people.filter((entry) => !rows.includes(entry));
  const quietTotal = props.total - rows.length;

  return (
    <Stack gap="sm">
      {shown.map((entry) => (
        <Stack key={entry.card.id} gap={8}>
          <Group gap="xs" wrap="nowrap" justify="space-between" mih={24}>
            <Group gap={8} wrap="nowrap" miw={0}>
              <Avatar src={avatarSrc(entry.user)} alt="" size={26} />
              <Text size="sm" c="dimmed" lineClamp={1}>
                <Text span inherit fw={600} c="bright">
                  {displayName(entry.user)}
                </Text>
                {' · '}
                {getRelativeTime(entry.card.createdAt)}
              </Text>
            </Group>
            {entry.user.id === props.myId && !isConfirmingRemove && (
              <Group gap={4} wrap="nowrap" style={{ flex: 'none' }}>
                <Tooltip label="Edit note" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="md"
                    radius="xl"
                    aria-label="Edit note"
                    onClick={props.onEdit}
                  >
                    <LuPencil size={16} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="Remove annotation" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    size="md"
                    radius="xl"
                    aria-label="Remove annotation"
                    onClick={() => setIsConfirmingRemove(true)}
                  >
                    <LuTrash2 size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            )}
          </Group>
          {entry.user.id === props.myId && isConfirmingRemove && (
            <Group justify="space-between" gap="xs" wrap="nowrap">
              <Stack gap={0} miw={0}>
                <Text size="sm" fw={500} c="red">
                  Remove annotation?
                </Text>
                {entry.card.note && (
                  <Text size="xs" c="dimmed">
                    Your note goes with it.
                  </Text>
                )}
              </Stack>
              <Group gap="xs" wrap="nowrap" style={{ flex: 'none' }}>
                <Button
                  variant="light"
                  color="gray"
                  size="xs"
                  radius="xl"
                  autoFocus
                  disabled={props.isRemoving}
                  onClick={() => setIsConfirmingRemove(false)}
                >
                  Cancel
                </Button>
                <Button
                  color="red"
                  size="xs"
                  radius="xl"
                  loading={props.isRemoving}
                  onClick={props.onRemove}
                >
                  Remove
                </Button>
              </Group>
            </Group>
          )}
          {entry.card.note && (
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
                text={entry.card.note}
                textProps={{ size: 'sm', fw: 500, fs: 'italic', c: 'gray' }}
              />
            </Spoiler>
          )}
        </Stack>
      ))}

      {hidden > 0 && (
        <Button
          variant="subtle"
          color="gray"
          size="compact-xs"
          radius="xl"
          w="fit-content"
          onClick={() => setShowAll(true)}
        >
          {hidden} more {hidden === 1 ? 'note' : 'notes'}
        </Button>
      )}

      {quietTotal > 0 && (
        <Group gap={8} wrap="nowrap">
          <Avatar.Group spacing={6}>
            {quiet.slice(0, 3).map((entry) => (
              <Avatar
                key={entry.user.id}
                src={avatarSrc(entry.user)}
                alt=""
                size={18}
              />
            ))}
          </Avatar.Group>
          <Text size="xs" c="dimmed" lineClamp={1}>
            {quiet[0] ? displayName(quiet[0].user) : 'Others'}
            {quiet[0] && quietTotal > 1 && ` +${quietTotal - 1}`}
          </Text>
        </Group>
      )}

      {props.actions}
    </Stack>
  );
}

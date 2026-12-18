'use client';

import { Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useSuspenseQueries } from '@tanstack/react-query';
import {
  Avatar,
  Box,
  Card,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { LuChevronLeft } from 'react-icons/lu';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getLibrariesForAnnotation } from '@/features/cards/lib/dal';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { getRelativeTime } from '@/lib/utils/time';
import type { AnnotationGroup } from '../../lib/annotationGroups';
import { LoadedPassage } from './ReaderAnnotationCard';
import { passageColor } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import styles from './MergedPassageFeed.module.css';

interface Props {
  group: AnnotationGroup;
  /** The article's normalized text, for quoting each passage */
  text: string;
  myId?: string;
  /** Points the article at one passage of the merged stroke */
  onFocusPassage: (cid: string | null) => void;
  /** Controls the opened passage; the owner then draws the way back */
  openCid?: string | null;
  onOpenChange?: (cid: string | null) => void;
  /** Quote the opened passage above its people */
  showQuote?: boolean;
}

function People(props: Props & { onOpen: (cid: string) => void }) {
  const passages = props.group.passages;
  const results = useSuspenseQueries({
    queries: passages.map((passage) => {
      const exact = annotationQuote(passage.view);
      return {
        queryKey: cardKeys.annotationLibrariesPreview(passage.view.url, exact),
        queryFn: () =>
          getLibrariesForAnnotation(passage.view.url, exact, { limit: 10 }),
      };
    }),
  });

  // You first, then people with notes, newest first
  const rows = results
    .flatMap((result, i) =>
      result.data.libraries.map((entry) => ({
        ...entry,
        passage: passages[i],
      })),
    )
    .sort(
      (a, b) =>
        Number(b.user.id === props.myId) - Number(a.user.id === props.myId) ||
        Number(!!b.card.note) - Number(!!a.card.note) ||
        b.card.createdAt.localeCompare(a.card.createdAt),
    );

  return (
    <Stack
      gap="xs"
      component="ul"
      m={0}
      p={0}
      style={{ listStyle: 'none' }}
      onMouseLeave={() => props.onFocusPassage(null)}
    >
      {rows.map((row) => {
        const cid = row.passage.view.cid;
        return (
          <li key={row.card.id}>
            <UnstyledButton
              display="block"
              w="100%"
              p="sm"
              bd="1px solid var(--mantine-color-default-border)"
              style={{ borderRadius: 'var(--mantine-radius-lg)' }}
              className={styles.row}
              onMouseEnter={() => props.onFocusPassage(cid)}
              onFocus={() => props.onFocusPassage(cid)}
              onClick={() => props.onOpen(cid)}
            >
              <Stack gap={6}>
                <Group gap={8} wrap="nowrap">
                  <Avatar
                    src={row.user.avatarUrl?.replace(
                      'avatar',
                      'avatar_thumbnail',
                    )}
                    alt=""
                    size={24}
                  />
                  <Text size="sm" c="dimmed" lineClamp={1}>
                    <Text span inherit fw={600} c="bright">
                      {row.user.name || `@${row.user.handle}`}
                    </Text>
                    {' · '}
                    {getRelativeTime(row.card.createdAt)}
                  </Text>
                </Group>
                {row.card.note && (
                  <Text size="sm" fw={500} fs="italic" c="gray" lineClamp={4}>
                    {row.card.note}
                  </Text>
                )}
                <Group gap={6} wrap="nowrap" align="stretch">
                  <Box
                    aria-hidden
                    w={3}
                    flex="none"
                    bg={passageColor(!!row.passage.myCardId)}
                    style={{ borderRadius: 2 }}
                  />
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {props.text.slice(row.passage.start, row.passage.end) ||
                      annotationQuote(row.passage.view)}
                  </Text>
                </Group>
              </Stack>
            </UnstyledButton>
          </li>
        );
      })}
    </Stack>
  );
}

/** Everyone across a merged stroke's passages; a row opens its passage */
export default function MergedPassageFeed(props: Props) {
  const [localCid, setLocalCid] = useState<string | null>(null);
  const isControlled = props.onOpenChange !== undefined;
  const openCid = isControlled ? (props.openCid ?? null) : localCid;
  const open = props.group.passages.find((p) => p.view.cid === openCid);

  const setOpen = (cid: string | null) => {
    if (props.onOpenChange) props.onOpenChange(cid);
    else setLocalCid(cid);
    props.onFocusPassage(cid);
  };
  const back = () => setOpen(null);

  if (open && isControlled) {
    return (
      <LoadedPassage
        passage={open}
        myId={props.myId}
        showQuote={props.showQuote}
        onLastRemoved={back}
      />
    );
  }

  if (open) {
    return (
      <Stack gap="sm">
        <Button
          variant="subtle"
          color="gray"
          size="compact-xs"
          radius="xl"
          w="fit-content"
          ml={-6}
          leftSection={<LuChevronLeft size={14} />}
          onClick={back}
        >
          All annotations
        </Button>
        <Card withBorder radius="lg" p="sm">
          <LoadedPassage
            passage={open}
            myId={props.myId}
            onLastRemoved={back}
          />
        </Card>
      </Stack>
    );
  }

  return (
    <Stack gap="xs">
      <ErrorBoundary
        fallback={
          <Text size="xs" c="dimmed">
            Could not load annotations
          </Text>
        }
      >
        <Suspense
          fallback={
            <Stack gap="sm">
              <Skeleton h={20} w="70%" radius="xl" />
              <Skeleton h={20} w="50%" radius="xl" />
            </Stack>
          }
        >
          <People {...props} onOpen={setOpen} />
        </Suspense>
      </ErrorBoundary>
    </Stack>
  );
}

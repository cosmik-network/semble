'use client';

import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import Link from 'next/link';
import {
  ActionIcon,
  Box,
  Divider,
  Group,
  Skeleton,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { MdOpenInNew } from 'react-icons/md';
import AnnotationCardActions from '@/features/cards/components/annotationCardActions/AnnotationCardActions';
import AnnotationPassage from '@/features/cards/components/annotationPassage/AnnotationPassage';
import { annotationQuote } from '@/features/cards/lib/annotation';
import useAnnotationLibraries from '@/features/cards/lib/queries/useAnnotationLibraries';
import { CardSaveSource } from '@/features/analytics/types';
import { getAnnotationHref } from '@/lib/utils/link';
import type {
  AnchoredPassage,
  AnnotationGroup,
} from '../../lib/annotationGroups';
import { useCloseReader } from '../ReaderShell/ReaderShell';
import AnnotatorThread from './AnnotatorThread';
import MergedPassageFeed from './MergedPassageFeed';

// Above the reader drawer, like the link cards
const MODAL_Z_INDEX = 300;

interface PassageProps {
  passage: AnchoredPassage;
  myId?: string;
  /** Quote the passage above its actions */
  showQuote?: boolean;
  onLastRemoved?: () => void;
}

function PassagePeople(props: PassageProps) {
  const view = props.passage.view;
  const libraries = useAnnotationLibraries({
    url: view.url,
    exact: annotationQuote(view),
  });

  // Offset pages can repeat an entry when one is added between loads
  const entries = new Map(
    libraries.data.pages
      .flatMap((page) => page.libraries)
      .map((entry) => [entry.card.id, entry]),
  );

  return (
    <AnnotatorThread
      entries={Array.from(entries.values())}
      myId={props.myId}
      url={view.url}
      onLastRemoved={props.onLastRemoved}
      hasMore={libraries.hasNextPage}
      onMore={libraries.fetchNextPage}
      isLoadingMore={libraries.isFetchingNextPage}
    />
  );
}

export function LoadedPassage(props: PassageProps) {
  const view = props.passage.view;
  const closeReader = useCloseReader();

  return (
    <Stack gap="lg">
      <Stack gap="sm">
        {props.showQuote && (
          <AnnotationPassage
            quote={annotationQuote(view)}
            color={props.passage.myCardId ? 'yellow' : 'blue'}
          />
        )}
        <Group gap="xs" wrap="nowrap">
          <Box flex={1} miw={0}>
            <AnnotationCardActions
              annotation={view}
              analyticsContext={{ saveSource: CardSaveSource.READER }}
              modalZIndex={MODAL_Z_INDEX}
            />
          </Box>
          <Tooltip label="Open annotation page" withArrow>
            <ActionIcon
              component={Link}
              href={getAnnotationHref(view.cid)}
              onClick={closeReader}
              variant="light"
              color="gray"
              radius="xl"
              aria-label="Open annotation page"
            >
              <MdOpenInNew size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Stack>
      <Divider />
      <ErrorBoundary
        fallback={
          <Text size="xs" c="dimmed">
            Could not load this annotation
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
          <PassagePeople {...props} />
        </Suspense>
      </ErrorBoundary>
    </Stack>
  );
}

interface Props {
  group: AnnotationGroup;
  /** The article's normalized text, for quoting merged passages */
  text: string;
  myId?: string;
  onFocusPassage: (cid: string | null) => void;
  /** See MergedPassageFeed */
  openCid?: string | null;
  onOpenChange?: (cid: string | null) => void;
  /** Quote the passage above its people, where nothing else shows it */
  showQuote?: boolean;
}

export default function ReaderAnnotationCard(props: Props) {
  const group = props.group;

  if (group.passages.length === 1) {
    return (
      <LoadedPassage
        passage={group.passages[0]}
        myId={props.myId}
        showQuote={props.showQuote}
      />
    );
  }

  return <MergedPassageFeed {...props} />;
}

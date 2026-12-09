'use client';

import { Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import Link from 'next/link';
import {
  ActionIcon,
  Box,
  Group,
  Skeleton,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { BsExclamation } from 'react-icons/bs';
import { MdOpenInNew } from 'react-icons/md';
import AnnotationCardActions from '@/features/cards/components/annotationCardActions/AnnotationCardActions';
import AnnotationPassage from '@/features/cards/components/annotationPassage/AnnotationPassage';
import { annotationQuote } from '@/features/cards/lib/annotation';
import useAnnotationLibraries from '@/features/cards/lib/queries/useAnnotationLibraries';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { CardSaveSource } from '@/features/analytics/types';
import { getAnnotationHref } from '@/lib/utils/link';
import type {
  AnchoredPassage,
  AnnotationGroup,
} from '../../lib/annotationGroups';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import { useCloseReader } from '../ReaderShell/ReaderShell';
import AnnotatorThread from './AnnotatorThread';
import MergedPassageFeed from './MergedPassageFeed';

// Above the reader drawer, like the link cards
const MODAL_Z_INDEX = 300;

interface PassageProps {
  passage: AnchoredPassage;
  myId?: string;
  /** Quote the passage above its people */
  showQuote?: boolean;
  /** A passage left with no annotations leaves its stroke by itself */
  onRemoved?: () => void;
}

function PassageDetails(props: PassageProps) {
  const view = props.passage.view;
  const exact =
    view.selectors.find((s) => s.type === 'TextQuoteSelector')?.exact ?? '';
  const libraries = useAnnotationLibraries({ url: view.url, exact });
  const removeAnnotation = useRemoveCardFromLibrary();
  const [isEditing, setIsEditing] = useState(false);
  const closeReader = useCloseReader();

  const entries = libraries.data.pages.flatMap((page) => page.libraries);
  // You first, then everyone else in the order the server gives
  const people = [
    ...entries.filter((entry) => entry.user.id === props.myId),
    ...entries.filter((entry) => entry.user.id !== props.myId),
  ];
  const total = Math.max(view.libraryCount, people.length);
  const myCard = people.find((entry) => entry.user.id === props.myId)?.card;
  const myCardId = props.passage.myCardId ?? myCard?.id;

  const remove = () => {
    if (!myCardId) return;
    removeAnnotation
      .mutateAsync(myCardId)
      .then(() => props.onRemoved?.())
      .catch(() =>
        notifications.show({
          color: 'red',
          message: 'Could not remove annotation',
          position: 'top-center',
          autoClose: 5000,
          withCloseButton: true,
          icon: <BsExclamation />,
        }),
      );
  };

  if (isEditing && myCardId) {
    return (
      <AnnotationNoteForm
        url={view.url}
        annotationCardId={myCardId}
        initialNote={myCard?.note ?? ''}
        onClose={() => setIsEditing(false)}
      />
    );
  }

  return (
    <AnnotatorThread
      people={people}
      total={total}
      myId={props.myId}
      onEdit={() => setIsEditing(true)}
      onRemove={remove}
      isRemoving={removeAnnotation.isPending}
      actions={
        <Group gap="xs" wrap="nowrap">
          <Box flex={1} miw={0}>
            <AnnotationCardActions
              annotation={view}
              analyticsContext={{ saveSource: CardSaveSource.READER }}
              modalZIndex={MODAL_Z_INDEX}
              menuWithinPortal={false}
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
      }
    />
  );
}

export function LoadedPassage(props: PassageProps) {
  const details = (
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
            <Skeleton h={28} w={120} radius="xl" />
          </Stack>
        }
      >
        <PassageDetails {...props} />
      </Suspense>
    </ErrorBoundary>
  );
  if (!props.showQuote) return details;
  return (
    <Stack gap="lg">
      <AnnotationPassage quote={annotationQuote(props.passage.view)} />
      {details}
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

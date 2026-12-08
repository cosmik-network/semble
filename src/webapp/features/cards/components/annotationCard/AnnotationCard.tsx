'use client';

import type { User } from '@/api-client';
import { Card, Collapse, Stack } from '@mantine/core';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { getAnnotationHref, getSembleHref } from '@/lib/utils/link';
import { useSettings } from '@/providers/settings';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';
import {
  type AnnotationDisplay,
  annotationNotes,
  annotationQuote,
} from '../../lib/annotation';
import NoteCardInline from '@/features/notes/components/noteCardInline/NoteCardInline';
import AnnotationPassage from '../annotationPassage/AnnotationPassage';
import AnnotationSource from '../annotationSource/AnnotationSource';
import AnnotationSourceRow from '../annotationSource/AnnotationSourceRow';
import AnnotationSourceSkeleton from '../annotationSource/Skeleton.AnnotationSource';
import AnnotationCardActions from '../annotationCardActions/AnnotationCardActions';
import CardAuthorRow from '../cardAuthorRow/CardAuthorRow';
import styles from './AnnotationCard.module.css';

interface Props {
  annotation: AnnotationDisplay;
  cardAuthor?: User;
  showAuthor?: boolean;
  showActions?: boolean;
  analyticsContext?: CardSaveAnalyticsContext;
  modalZIndex?: number;
  linkToAnnotation?: boolean;
  notesOpen?: boolean;
}

export default function AnnotationCard(props: Props) {
  const { settings } = useSettings();
  const [showNotes, setShowNotes] = useState(props.notesOpen ?? false);
  const [prevNotesOpen, setPrevNotesOpen] = useState(props.notesOpen);
  if (props.notesOpen !== prevNotesOpen) {
    setPrevNotesOpen(props.notesOpen);
    setShowNotes(props.notesOpen ?? false);
  }

  const quote = annotationQuote(props.annotation);
  const notes = annotationNotes(props.annotation);
  // Without the action row there is no toggle, so notes stay open
  const notesShown = showNotes || !props.showActions;

  const sourceHref = getSembleHref(props.annotation.url, {
    viaCardId: props.annotation.id,
  });
  const isList = settings.cardView === 'list';

  return (
    <Card
      component="article"
      radius={isList ? 0 : 'lg'}
      p={isList ? 'xs' : 'sm'}
      flex={1}
      h="100%"
      withBorder={!isList}
      className={styles.root}
    >
      {props.linkToAnnotation && (
        <Link
          href={getAnnotationHref(props.annotation.cid, {
            viaCardId: props.annotation.id,
          })}
          className={styles.link}
          aria-label={quote || props.annotation.url}
        />
      )}
      <Stack justify="space-between" flex={1} gap={isList ? 'xs' : 'md'}>
        {/* No gap here: Collapse only leaves the layout after it closes, so a
            Stack gap would snap shut at the end. The spacing lives inside it. */}
        <Stack gap={0}>
          <AnnotationPassage quote={quote} />
          {notes.length > 0 && (
            <Collapse
              expanded={notesShown}
              animateOpacity={false}
              transitionDuration={150}
            >
              <Stack gap="xs" pt="calc(var(--mantine-spacing-xs) + 4px)">
                {notes.map((note) => (
                  <NoteCardInline
                    key={note.id}
                    note={{ id: note.id, text: note.text }}
                    cardAuthor={note.author}
                  />
                ))}
              </Stack>
            </Collapse>
          )}
        </Stack>

        <Stack gap={isList ? 'xs' : 'md'}>
          <ErrorBoundary
            fallback={
              <AnnotationSourceRow
                url={props.annotation.url}
                href={sourceHref}
              />
            }
          >
            <Suspense fallback={<AnnotationSourceSkeleton />}>
              <AnnotationSource url={props.annotation.url} href={sourceHref} />
            </Suspense>
          </ErrorBoundary>

          {props.showAuthor && props.cardAuthor && (
            <CardAuthorRow author={props.cardAuthor} />
          )}

          {props.showActions && (
            <AnnotationCardActions
              annotation={props.annotation}
              analyticsContext={props.analyticsContext}
              modalZIndex={props.modalZIndex}
              notesShown={showNotes}
              onToggleNotes={
                notes.length > 0
                  ? () => setShowNotes((shown) => !shown)
                  : undefined
              }
            />
          )}
        </Stack>
      </Stack>
    </Card>
  );
}

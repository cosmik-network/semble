'use client';

import type { AnnotationCard as AnnotationCardType } from '@semble/types';
import { Box, Button, Collapse, Stack } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useId } from 'react';
import { IoChevronDown } from 'react-icons/io5';
import { useSettings } from '@/providers/settings';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';
import styles from './AnnotationBundle.module.css';

interface Props {
  annotations: AnnotationCardType[];
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function AnnotationBundle(props: Props) {
  const { settings } = useSettings();
  const [expanded, { toggle }] = useDisclosure(false);
  const restId = useId();

  const [first, ...rest] = props.annotations;
  if (!first) return null;

  const renderCard = (annotation: AnnotationCardType) => (
    <AnnotationCard
      key={annotation.id}
      annotation={annotation}
      showActions
      linkToAnnotation
      notesOpen={expanded}
      analyticsContext={props.analyticsContext}
    />
  );

  if (rest.length === 0) return renderCard(first);

  return (
    <Stack gap={0} align="stretch" className={styles.root}>
      <Box className={styles.top}>{renderCard(first)}</Box>

      {/* List view draws cards without borders, so there is no deck to stack */}
      {settings.cardView !== 'list' && (
        <Collapse expanded={!expanded} transitionDuration={150}>
          <Box
            className={styles.deck}
            data-layers={Math.min(rest.length, 2)}
            onClick={toggle}
          >
            <Box className={styles.edge} data-depth={1} />
            {rest.length > 1 && <Box className={styles.edge} data-depth={2} />}
          </Box>
        </Collapse>
      )}

      <Collapse
        id={restId}
        expanded={expanded}
        // Cards kept mounted while hidden don't open their notes on expand
        keepMounted={false}
        animateOpacity={false}
        transitionDuration={150}
      >
        <Stack gap="xs" align="stretch" pt="xs">
          {rest.map(renderCard)}
        </Stack>
      </Collapse>

      <Box mt="xs">
        <Button
          variant="light"
          color="gray"
          size="xs"
          radius="xl"
          rightSection={
            <IoChevronDown
              size={14}
              style={{
                transform: expanded ? 'rotate(180deg)' : undefined,
                transition: 'transform 200ms ease',
              }}
            />
          }
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={restId}
        >
          {expanded ? 'Show less' : `Show ${rest.length} more`}
        </Button>
      </Box>
    </Stack>
  );
}

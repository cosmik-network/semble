'use client';

import { useCallback, useId } from 'react';
import { CloseButton, Group, ScrollArea, Stack, Text } from '@mantine/core';
import { useScrollFade } from '@/hooks/useScrollFade';
import type { AnnotationGroup } from '../../lib/annotationGroups';
import ReaderAnnotationCard from '../ReaderAnnotationCard/ReaderAnnotationCard';
import styles from './ReaderAnnotationPanel.module.css';

interface Props {
  group: AnnotationGroup;
  text: string;
  myId?: string;
  onClose: () => void;
  onFocusPassage: (cid: string | null) => void;
}

/** A busy passage's annotations, beside the article instead of over it */
export default function ReaderAnnotationPanel(props: Props) {
  const titleId = useId();
  const { setViewport, maskImage, updateFade } = useScrollFade();
  const focusOnOpen = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);

  return (
    <aside
      ref={focusOnOpen}
      tabIndex={-1}
      aria-labelledby={titleId}
      className={styles.panel}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        // Only the panel, not the reader around it
        e.stopPropagation();
        props.onClose();
      }}
    >
      <Group
        justify="space-between"
        wrap="nowrap"
        px="md"
        pt="md"
        pb="xs"
        gap="xs"
      >
        <Stack gap={0}>
          <Text fw={600} id={titleId}>
            {props.group.count}{' '}
            {props.group.count === 1 ? 'annotation' : 'annotations'}
          </Text>
          <Text size="xs" fw={500} c="gray">
            on this passage
          </Text>
        </Stack>
        <CloseButton aria-label="Close annotations" onClick={props.onClose} />
      </Group>
      <ScrollArea
        type="auto"
        style={{ flex: 1, minHeight: 0 }}
        viewportRef={setViewport}
        onScrollPositionChange={updateFade}
        styles={{
          viewport: maskImage
            ? { maskImage, WebkitMaskImage: maskImage }
            : undefined,
        }}
      >
        <Stack px="md" pt={4} className={styles.content}>
          <ReaderAnnotationCard
            group={props.group}
            text={props.text}
            myId={props.myId}
            onClose={props.onClose}
            onFocusPassage={props.onFocusPassage}
          />
        </Stack>
      </ScrollArea>
    </aside>
  );
}

'use client';

import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  ActionIcon,
  Box,
  CloseButton,
  Drawer,
  Group,
  ScrollArea,
  Text,
  Transition,
  type MantineTransition,
} from '@mantine/core';
import { useMediaQuery, useReducedMotion } from '@mantine/hooks';
import { LuArrowLeft } from 'react-icons/lu';
import { SUBTLE_OVERLAY_PROPS } from '@/styles/overlays';
import { useScrollFade } from '@/hooks/useScrollFade';
import type { AnnotationGroup } from '../../lib/annotationGroups';
import ReaderAnnotationCard from '../ReaderAnnotationCard/ReaderAnnotationCard';

const SIDE_WIDTH = 360;
const BORDER = '1px solid var(--mantine-color-default-border)';
const EDGE = 'calc(-1 * var(--mb-padding, var(--mantine-spacing-md)))';

// Growing the width, not sliding over, so the article reflows beside it
const sideTransition: MantineTransition = {
  in: { width: SIDE_WIDTH, opacity: 1 },
  out: { width: 0, opacity: 0 },
  transitionProperty: 'width, opacity',
};

interface Props {
  opened: boolean;
  /** Resets the panel's state when it moves to another passage */
  targetKey?: string;
  /** Kept while closing, so the content stays through the exit */
  group?: AnnotationGroup;
  text: string;
  myId?: string;
  onClose: () => void;
  onFocusPassage: (cid: string | null) => void;
}

interface ContentProps extends Omit<Props, 'opened' | 'targetKey' | 'group'> {
  group: AnnotationGroup;
  isSide: boolean;
}

function PanelContent(props: ContentProps) {
  // A passage opened from a merged stroke; the way back sits in the header
  const [openCid, setOpenCid] = useState<string | null>(null);
  // Only while that passage is still part of a merged stroke
  const isOpen =
    props.group.passages.length > 1 &&
    props.group.passages.some((p) => p.view.cid === openCid);

  const containerRef = useRef<HTMLElement | null>(null);
  const setContainer = useCallback((el: HTMLElement | null) => {
    containerRef.current = el;
    el?.focus({ preventScroll: true });
  }, []);
  // The button pressed to get here unmounts, so focus stays in the panel
  const keepFocus = () => containerRef.current?.focus({ preventScroll: true });

  const changeOpen = (cid: string | null) => {
    setOpenCid(cid);
    keepFocus();
  };

  const back = () => {
    changeOpen(null);
    props.onFocusPassage(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    // Only this panel, not the reader it sits in
    e.stopPropagation();
    if (isOpen) back();
    else props.onClose();
  };

  const title = (
    <Group gap={6} wrap="nowrap" miw={0}>
      {isOpen && (
        <ActionIcon
          variant="subtle"
          color="gray"
          radius="xl"
          ml={-6}
          aria-label="All annotations"
          onClick={back}
        >
          <LuArrowLeft size={18} />
        </ActionIcon>
      )}
      {props.isSide ? (
        <Text fw={600}>Annotations</Text>
      ) : (
        <Drawer.Title fw={600}>Annotations</Drawer.Title>
      )}
    </Group>
  );

  const { setViewport, maskImage, updateFade } = useScrollFade();
  // Fades the edges with more to scroll to, as in the links drawer
  const scroller = (children: ReactNode) => (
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
      {children}
    </ScrollArea>
  );

  const card = (
    <ReaderAnnotationCard
      group={props.group}
      text={props.text}
      myId={props.myId}
      onClose={props.onClose}
      onFocusPassage={props.onFocusPassage}
      openCid={openCid}
      onOpenChange={changeOpen}
      showQuote
    />
  );

  if (!props.isSide) {
    return (
      <Drawer.Content ref={setContainer} onKeyDown={onKeyDown}>
        <Drawer.Header p="sm">
          {title}
          <Drawer.CloseButton aria-label="Close annotations" />
        </Drawer.Header>
        <Drawer.Body p={0}>
          {scroller(
            <Box
              px="sm"
              pb="calc(var(--mantine-spacing-sm) + env(safe-area-inset-bottom))"
            >
              {card}
            </Box>,
          )}
        </Drawer.Body>
      </Drawer.Content>
    );
  }

  return (
    <Box
      ref={setContainer}
      tabIndex={-1}
      w={SIDE_WIDTH}
      h="100%"
      display="flex"
      style={{ flexDirection: 'column', outline: 'none' }}
      onKeyDown={onKeyDown}
    >
      <Group
        justify="space-between"
        wrap="nowrap"
        gap="xs"
        px="sm"
        mih={60}
        style={{ flex: 'none' }}
      >
        {title}
        <CloseButton aria-label="Close annotations" onClick={props.onClose} />
      </Group>
      {scroller(
        // Clears the reader's floating toolbar
        <Box px="sm" pb="5rem">
          {card}
        </Box>,
      )}
    </Box>
  );
}

/**
 * A busy passage's annotations: beside the article on wide screens, pushing
 * it over, and a sheet from the bottom on phones
 */
export default function ReaderAnnotationPanel(props: Props) {
  const isDesktop = useMediaQuery('(min-width: 48em)', false);
  const reduceMotion = useReducedMotion();

  const content = props.group && (
    <PanelContent
      key={props.targetKey}
      group={props.group}
      text={props.text}
      myId={props.myId}
      isSide={isDesktop}
      onClose={props.onClose}
      onFocusPassage={props.onFocusPassage}
    />
  );

  if (isDesktop) {
    return (
      <Transition
        mounted={props.opened}
        transition={sideTransition}
        duration={reduceMotion ? 0 : 200}
        timingFunction="cubic-bezier(0.23, 1, 0.32, 1)"
      >
        {(style) => (
          <Box
            component="aside"
            aria-label="Annotations"
            flex="none"
            // Out through the reader drawer's padding to its edges
            mt={EDGE}
            mr={EDGE}
            mb={EDGE}
            bg="var(--mantine-color-body)"
            style={{
              ...style,
              minHeight: 0,
              overflow: 'hidden',
              overscrollBehavior: 'contain',
              borderLeft: BORDER,
            }}
          >
            {content}
          </Box>
        )}
      </Transition>
    );
  }

  return (
    <Drawer.Root
      opened={props.opened}
      onClose={props.onClose}
      position="bottom"
      size="60%"
      // Escape steps back out of an opened passage first, so it is handled
      // in the content
      closeOnEscape={false}
      // Header fixed, list scrolling below it, as in the links drawer
      styles={{
        content: { display: 'flex', flexDirection: 'column' },
        body: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      }}
    >
      <Drawer.Overlay {...SUBTLE_OVERLAY_PROPS} />
      {content}
    </Drawer.Root>
  );
}

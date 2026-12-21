'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Box,
  CloseButton,
  Drawer,
  Group,
  ScrollArea,
  Stack,
  Text,
  Transition,
  type MantineTransition,
} from '@mantine/core';
import { useMediaQuery, useWindowEvent } from '@mantine/hooks';
import { LuArrowLeft } from 'react-icons/lu';
import { useScrollFade } from '@/hooks/useScrollFade';
import { getDomain } from '@/lib/utils/link';
import type {
  AnnotationGroup,
  AnnotationVisibility,
} from '../../lib/annotationGroups';
import ReaderAnnotationCard from '../ReaderAnnotationCard/ReaderAnnotationCard';
import {
  READER_LAYER_ATTRIBUTE,
  isEscapeTaken,
  useHoldReaderEscape,
  useReaderToolbarInset,
} from '../ReaderShell/ReaderShell';
import { SIDE_PANEL_TRANSITION } from '../ReaderToolbar/ReaderToolbar';
import PageAnnotationList, { AnnotationFilter } from './PageAnnotationList';

const SIDE_WIDTH = 360;
const BORDER = '1px solid var(--mantine-color-default-border)';
const EDGE = 'calc(-1 * var(--mb-padding, var(--mantine-spacing-md)))';

// Growing the width, not sliding over, so the article reflows beside it
const sideTransition: MantineTransition = {
  in: { width: SIDE_WIDTH, opacity: 1 },
  out: { width: 0, opacity: 0 },
  transitionProperty: 'width, opacity',
};

/** Where the annotations panel is: the page's list, or one stroke */
export interface AnnotationPanelState {
  opened: boolean;
  /** The opened stroke's passages; null for every passage on the page.
   * Kept while closing, so the content stays through the exit */
  cids: string[] | null;
  /** Counts moves, so each one starts the panel's content afresh */
  seq: number;
}

export const CLOSED_ANNOTATION_PANEL: AnnotationPanelState = {
  opened: false,
  cids: null,
  seq: 0,
};

interface Props {
  opened: boolean;
  /** Resets the panel's state when it moves */
  targetKey: string;
  /** The opened stroke's group; none for the page's list */
  group?: AnnotationGroup;
  /** The shown strokes' groups, in reading order */
  groups: AnnotationGroup[];
  /** Passages whose quote isn't in the article */
  unanchored: AnnotationGroup[];
  text: string;
  myId?: string;
  articleUrl: string;
  visibility: AnnotationVisibility;
  onVisibilityChange: (visibility: AnnotationVisibility) => void;
  /** Opens a stroke from the page's list */
  onSelect: (groupId: string) => void;
  /** Up from a stroke to the page's list */
  onBack: () => void;
  onClose: () => void;
  onFocusPassage: (cid: string | null) => void;
}

const annotationCount = (count: number) =>
  `${count} ${count === 1 ? 'annotation' : 'annotations'}`;

function groupSubtitle(
  group: AnnotationGroup,
  isUnanchored: boolean,
  isPassageOpen: boolean,
) {
  if (isUnanchored) return 'Not found on this page';
  if (isPassageOpen || group.passages.length === 1) return undefined;
  return `${group.passages.length} overlapping passages`;
}

interface HeadingProps {
  title: string;
  subtitle?: string;
  isSide: boolean;
}

function PanelHeading(props: HeadingProps) {
  return (
    <Stack gap={0} miw={0}>
      {props.isSide ? (
        <Text fw={600}>{props.title}</Text>
      ) : (
        <Drawer.Title fw={600}>{props.title}</Drawer.Title>
      )}
      {props.subtitle && (
        <Text fw={500} size="xs" c="dimmed" truncate>
          {props.subtitle}
        </Text>
      )}
    </Stack>
  );
}

interface ContentProps extends Omit<Props, 'targetKey'> {
  isSide: boolean;
}

function PanelContent(props: ContentProps) {
  // A passage opened from a merged stroke; the way back sits in the header
  const [openCid, setOpenCid] = useState<string | null>(null);
  const openPassage =
    props.group && props.group.passages.length > 1
      ? props.group.passages.find((p) => p.view.cid === openCid)
      : undefined;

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
    if (!openPassage) {
      props.onBack();
      return;
    }
    changeOpen(null);
    props.onFocusPassage(null);
  };

  // From anywhere in the reader, whose own Escape is held while this is open
  useWindowEvent('keydown', (e) => {
    if (e.key !== 'Escape' || !props.opened || isEscapeTaken(e)) return;
    if (props.group) back();
    else props.onClose();
  });

  const title = props.group ? (
    <Group gap={6} wrap="nowrap" miw={0}>
      <ActionIcon
        variant="subtle"
        color="gray"
        radius="xl"
        ml={-6}
        aria-label={
          openPassage
            ? `Back to ${annotationCount(props.group.count)}`
            : 'Back to all annotations'
        }
        onClick={back}
      >
        <LuArrowLeft size={18} />
      </ActionIcon>
      <PanelHeading
        title={annotationCount(
          openPassage?.view.libraryCount ?? props.group.count,
        )}
        subtitle={groupSubtitle(
          props.group,
          props.unanchored.includes(props.group),
          !!openPassage,
        )}
        isSide={props.isSide}
      />
    </Group>
  ) : (
    <PanelHeading
      title="Annotations"
      subtitle={getDomain(props.articleUrl)}
      isSide={props.isSide}
    />
  );

  const headerEnd = (closeButton: ReactNode) =>
    props.group ? (
      closeButton
    ) : (
      <Group gap="xs" wrap="nowrap" ml="auto" style={{ flex: 'none' }}>
        <AnnotationFilter
          visibility={props.visibility}
          onVisibilityChange={props.onVisibilityChange}
        />
        {closeButton}
      </Group>
    );

  const { setViewport, maskImage, updateFade } = useScrollFade();
  const scroller = (children: ReactNode) => (
    <ScrollArea
      type="auto"
      overscrollBehavior="contain"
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

  const card = props.group ? (
    <ReaderAnnotationCard
      group={props.group}
      text={props.text}
      myId={props.myId}
      onFocusPassage={props.onFocusPassage}
      openCid={openCid}
      onOpenChange={changeOpen}
      showQuote
    />
  ) : (
    <PageAnnotationList
      groups={props.groups}
      unanchored={props.unanchored}
      text={props.text}
      myId={props.myId}
      isFiltered={!props.visibility.mine || !props.visibility.others}
      onSelect={props.onSelect}
    />
  );

  // Inside the drawer's content, which stays mounted so it animates
  if (!props.isSide) {
    return (
      <Box
        ref={setContainer}
        tabIndex={-1}
        flex={1}
        mih={0}
        display="flex"
        style={{ flexDirection: 'column', outline: 'none' }}
      >
        <Drawer.Header p="sm">
          {title}
          {headerEnd(
            <Drawer.CloseButton aria-label="Close annotations" ml={0} />,
          )}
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
      </Box>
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
        {headerEnd(
          <CloseButton
            aria-label="Close annotations"
            onClick={props.onClose}
          />,
        )}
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
 * Every annotation on the page, and one passage's at a time: beside the
 * article on wide screens, pushing it over, and a sheet from the bottom on
 * phones
 */
export default function ReaderAnnotationPanel(props: Props) {
  const isDesktop = useMediaQuery('(min-width: 48em)', false);
  useHoldReaderEscape(props.opened);
  // The panel's width and its border
  useReaderToolbarInset(isDesktop && props.opened ? SIDE_WIDTH + 1 : 0);

  const content = (
    <PanelContent
      key={props.targetKey}
      opened={props.opened}
      group={props.group}
      groups={props.groups}
      unanchored={props.unanchored}
      text={props.text}
      myId={props.myId}
      articleUrl={props.articleUrl}
      visibility={props.visibility}
      onVisibilityChange={props.onVisibilityChange}
      onSelect={props.onSelect}
      onBack={props.onBack}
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
        duration={SIDE_PANEL_TRANSITION.duration}
        timingFunction={SIDE_PANEL_TRANSITION.timingFunction}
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
      size="45%"
      // Not modal: the passage stays readable above it, the article keeps
      // scrolling, and tapping another passage switches the sheet to it
      lockScroll={false}
      trapFocus={false}
      closeOnClickOutside={false}
      // Escape steps back out of an opened passage first, so the content
      // handles it
      closeOnEscape={false}
      {...{ [READER_LAYER_ATTRIBUTE]: true }}
      // Header fixed, list scrolling below it, as in the links drawer
      styles={{
        content: {
          display: 'flex',
          flexDirection: 'column',
          // With no overlay, an edge and shadow set it apart from the article
          boxShadow: `0 -1px 0 var(--mantine-color-default-border), 0 -8px 24px rgb(0 0 0 / 0.08)`,
        },
        body: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      }}
    >
      {/* Mounted across opens: content mounting already open skips the
          enter animation, and only the inner part is keyed per open */}
      <Drawer.Content>{content}</Drawer.Content>
    </Drawer.Root>
  );
}

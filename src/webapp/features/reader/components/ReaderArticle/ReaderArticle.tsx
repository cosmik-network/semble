'use client';

import {
  Alert,
  Box,
  Button,
  Container,
  Popover,
  ScrollArea,
  Stack,
  Text,
  Title,
  useDelayedHover,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMediaQuery, useMergedRef } from '@mantine/hooks';
import { MdErrorOutline } from 'react-icons/md';
import type { UseQueryResult } from '@tanstack/react-query';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { AnnotationView, TextQuoteSelector } from '@semble/types';
import { BsExclamation } from 'react-icons/bs';
import type { ReaderContent } from '@/app/api/reader/route';
import { useAuth } from '@/hooks/useAuth';
import { useScrollFade } from '@/hooks/useScrollFade';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { buildTextIndex, textRects } from '../../lib/anchorTextQuote';
import {
  groupAnnotations,
  type AnnotationGroup,
  type AnnotationVisibility,
} from '../../lib/annotationGroups';
import { parseReaderContent } from '../../lib/parseReaderContent';
import { textQuoteSelectorFromSelection } from '../../lib/textQuoteSelectorFromSelection';
import { usePassageHighlight } from '../../lib/usePassageHighlight';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import AnnotationSavedBar from '../AnnotationSavedBar/AnnotationSavedBar';
import ReaderAnnotationCard from '../ReaderAnnotationCard/ReaderAnnotationCard';
import ReaderAnnotationPanel from '../ReaderAnnotationPanel/ReaderAnnotationPanel';
import ReaderAnnotationLayer, {
  ReaderAnnotationRail,
  type RailTick,
  type LineRect,
  type Stroke,
} from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import SelectionToolbar from '../SelectionToolbar/SelectionToolbar';
import {
  READER_CONTAINER_SIZE,
  type ReaderSettings,
} from '../ReaderTextSettings/ReaderTextSettings';
import ReaderArticleSkeleton from './Skeleton.ReaderArticle';
import styles from './ReaderArticle.module.css';

interface Passage {
  id: number;
  selector: TextQuoteSelector;
  range: Range;
  rect: { top: number; left: number; width: number; height: number };
}

type Stage = 'select' | 'saved' | 'note';

interface AnnotationLayout {
  /** The article's normalized text */
  text: string;
  strokes: Stroke[];
  ticks: RailTick[];
  /** Whether the margin beside the text fits the rail */
  hasRailRoom: boolean;
}

const EMPTY_LAYOUT: AnnotationLayout = {
  text: '',
  strokes: [],
  ticks: [],
  hasRailRoom: false,
};

const RAIL_WIDTH = 24;

function boundingRect(rects: LineRect[]): LineRect {
  const top = Math.min(...rects.map((r) => r.top));
  const left = Math.min(...rects.map((r) => r.left));
  const bottom = Math.max(...rects.map((r) => r.top + r.height));
  const right = Math.max(...rects.map((r) => r.left + r.width));
  return { top, left, width: right - left, height: bottom - top };
}

// Past one annotation, a passage opens in the side panel
const PANEL_MIN_COUNT = 2;
const isBusy = (group: AnnotationGroup) => group.count >= PANEL_MIN_COUNT;
// Where the panel sits beside the article rather than over it
const WIDE_SCREEN = '(min-width: 48em)';

/** A card's stroke by its passages, which outlive re-measures and merges */
interface CardTarget {
  cids: string[];
}

interface ActivePassage {
  passage: Passage;
  stage: Stage;
  savedCardId?: string;
  savedCid?: string;
}

// Relative to the article, so the anchor scrolls with the text
function rectWithin(range: Range, container: HTMLElement) {
  const rect = range.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  return {
    top: rect.top - containerRect.top,
    left: rect.left - containerRect.left,
    width: rect.width,
    height: rect.height,
  };
}

function showError(message: string) {
  notifications.show({
    color: 'red',
    message,
    position: 'top-center',
    autoClose: 5000,
    withCloseButton: true,
    icon: <BsExclamation />,
  });
}

interface Props {
  reader: UseQueryResult<ReaderContent>;
  settings: ReaderSettings;
  articleUrl: string;
  annotations?: AnnotationView[];
  annotationVisibility: AnnotationVisibility;
}

export default function ReaderArticle(props: Props) {
  const { reader, settings, articleUrl } = props;
  const { setViewport, maskImage, updateFade } = useScrollFade();
  const viewportRef = useRef<HTMLDivElement>(null);
  const mergedViewportRef = useMergedRef(setViewport, viewportRef);
  const myId = useAuth().user?.id;

  // Hover opens the popover and click opens the link; on touch, tap opens the popover
  const isHoverDevice = useMediaQuery(
    '(hover: hover) and (pointer: fine)',
    true,
    { getInitialValueInEffect: false },
  );

  const articleRef = useRef<HTMLDivElement>(null);
  const passageCount = useRef(0);
  const [active, setActive] = useState<ActivePassage | null>(null);
  const addAnnotation = useAddAnnotation();
  const removeAnnotation = useRemoveCardFromLibrary();

  const stage = active?.stage;
  const activeId = active?.passage.id;
  const savedCardId = active?.savedCardId;

  const [layout, setLayout] = useState(EMPTY_LAYOUT);
  const measure = useEffectEvent(() => {
    const container = articleRef.current;
    if (!container || !props.annotations?.length) {
      setLayout(EMPTY_LAYOUT);
      return;
    }
    const index = buildTextIndex(container);
    const groups = groupAnnotations(
      index,
      props.annotations,
      myId,
      props.annotationVisibility,
    );
    const box = container.getBoundingClientRect();
    const toLocal = (start: number, end: number) =>
      textRects(index, start, end).map((rect) => ({
        top: rect.top - box.top,
        left: rect.left - box.left,
        width: rect.width,
        height: rect.height,
      }));
    const strokes = groups.map((group) => ({
      group,
      rects: toLocal(group.start, group.end),
      passageRects:
        group.passages.length > 1
          ? Object.fromEntries(
              group.passages.map((p) => [p.view.cid, toLocal(p.start, p.end)]),
            )
          : undefined,
    }));

    const viewport = viewportRef.current;
    if (!viewport) {
      setLayout({ ...EMPTY_LAYOUT, text: index.text, strokes });
      return;
    }
    const viewportBox = viewport.getBoundingClientRect();
    const contentTop = box.top - viewportBox.top + viewport.scrollTop;
    const toFraction = (top: number) =>
      (contentTop + top) / viewport.scrollHeight;
    const ticks = strokes.flatMap((stroke) => {
      const first = stroke.rects[0];
      const last = stroke.rects.at(-1);
      if (!first || !last) return [];
      return {
        id: stroke.group.id,
        isMine: stroke.group.isMine,
        fraction: toFraction(first.top),
        endFraction: toFraction(last.top + last.height),
        passages: stroke.group.passages.map((p) => ({
          url: p.view.url,
          exact: annotationQuote(p.view),
        })),
        count: stroke.group.count,
      };
    });

    setLayout({
      text: index.text,
      strokes,
      ticks,
      hasRailRoom: box.left - viewportBox.left >= RAIL_WIDTH,
    });
  });

  const [freshCardId, setFreshCardId] = useState<string | null>(null);
  const freshGroupId = freshCardId
    ? layout.strokes.find((stroke) =>
        stroke.group.passages.some((p) => p.myCardId === freshCardId),
      )?.group.id
    : undefined;

  // The flat selection highlight holds the passage until its stroke arrives
  const hasSavedStroke =
    !!savedCardId &&
    layout.strokes.some((stroke) =>
      stroke.group.passages.some((p) => p.myCardId === savedCardId),
    );
  usePassageHighlight(
    active && stage !== 'select' && !hasSavedStroke
      ? active.passage.range
      : null,
  );

  // The count remounts the stroke, so jumping to it again replays the flash
  const [flash, setFlash] = useState<{ id: string; count: number } | null>(
    null,
  );

  const scrollToStroke = (id: string, at: number) => {
    const viewport = viewportRef.current;
    const container = articleRef.current;
    const stroke = layout.strokes.find((s) => s.group.id === id);
    if (!viewport || !container || !stroke?.rects.length) return;
    const contentTop =
      container.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top +
      viewport.scrollTop;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    viewport.scrollTo({
      top: contentTop + stroke.rects[0].top - viewport.clientHeight * at,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const jumpToStroke = (id: string) => {
    // A third of the way down, where reading starts
    scrollToStroke(id, 1 / 3);
    setFlash((current) => ({ id, count: (current?.count ?? 0) + 1 }));
  };

  const hasArticle = !!reader.data;
  useLayoutEffect(() => {
    measure();
  }, [
    hasArticle,
    reader.data?.content,
    settings.showLinks,
    isHoverDevice,
    props.annotations,
    myId,
    props.annotationVisibility,
  ]);

  // Font size and width changes reflow the text under the strokes; the
  // viewport also moves the margin the rail needs
  useEffect(() => {
    const container = articleRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(container);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, [hasArticle]);

  // Closed cards keep their target, so modals opened from them stay mounted
  const [card, setCard] = useState<{
    target: CardTarget;
    mode: 'closed' | 'hover' | 'pinned';
  } | null>(null);
  const cardOpen = card !== null && card.mode !== 'closed';
  const isPinned = card?.mode === 'pinned';
  const cardTarget = card?.target;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // The passage a merged card is pointing at, painted solid in the article
  const [focus, setFocus] = useState<{ card: string; cid: string | null }>();
  // Hands the hovered stroke to the delayed open, which takes no arguments
  const pendingCard = useRef<CardTarget | null>(null);

  const closeCard = () =>
    setCard((current) => current && { ...current, mode: 'closed' });
  const pinCard = (target: CardTarget) => setCard({ target, mode: 'pinned' });

  const { openDropdown, closeDropdown } = useDelayedHover({
    open: () => {
      const target = pendingCard.current;
      if (!target) return;
      setCard((current) =>
        current?.mode === 'pinned' ? current : { target, mode: 'hover' },
      );
    },
    close: () =>
      setCard((current) =>
        current?.mode === 'hover' ? { ...current, mode: 'closed' } : current,
      ),
    openDelay: 300,
    closeDelay: 200,
  });

  // The card's stroke, looked up fresh so it follows reflows
  const cardStroke = cardTarget
    ? layout.strokes.find((stroke) =>
        stroke.group.passages.some((p) => cardTarget.cids.includes(p.view.cid)),
      )
    : undefined;
  // The card sits beside the whole stroke, never over any of its lines
  const cardRect = cardStroke?.rects.length
    ? boundingRect(cardStroke.rects)
    : undefined;

  // Busy passages open in a drawer. Its target outlives closing, so the
  // drawer keeps its content while it animates out
  const [panel, setPanel] = useState<{
    target: CardTarget;
    opened: boolean;
    /** Counts opens, so each one starts the panel afresh */
    seq: number;
  } | null>(null);
  const panelTarget = panel?.opened ? panel.target : null;
  const shownPanelStroke = panel
    ? layout.strokes.find((stroke) =>
        stroke.group.passages.some((p) =>
          panel.target.cids.includes(p.view.cid),
        ),
      )
    : undefined;
  const panelStroke = panelTarget ? shownPanelStroke : undefined;
  // A panel whose stroke is gone is closed, not hidden, so it can't reopen
  // by itself when the stroke comes back
  if (panel?.opened && !shownPanelStroke) {
    setPanel({ ...panel, opened: false });
  }
  const focusOwner = cardOpen && !active ? cardTarget : panelTarget;

  const changePanel = (target: CardTarget | null) => {
    setPanel((current) =>
      target
        ? { target, opened: true, seq: (current?.seq ?? 0) + 1 }
        : current && { ...current, opened: false },
    );
    setFocus(undefined);
  };

  const togglePanel = (id: string, cids: string[]) => {
    closeCard();
    if (panelTarget?.cids[0] === cids[0]) {
      changePanel(null);
      return;
    }
    changePanel({ cids });
    // On phones the panel is a sheet over the lower part, so lift the passage
    // above it
    if (!window.matchMedia(WIDE_SCREEN).matches) scrollToStroke(id, 0.1);
  };

  const selectTick = (id: string) => {
    jumpToStroke(id);
    const stroke = layout.strokes.find((s) => s.group.id === id);
    if (stroke && isBusy(stroke.group)) {
      closeCard();
      changePanel({ cids: stroke.group.passages.map((p) => p.view.cid) });
    }
  };

  const strokeAt = (
    clientX: number,
    clientY: number,
  ): (CardTarget & { id: string; isBusy: boolean }) | null => {
    const container = articleRef.current;
    if (!container) return null;
    const box = container.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    for (const stroke of layout.strokes) {
      const isHit = stroke.rects.some(
        (r) =>
          x >= r.left &&
          x <= r.left + r.width &&
          y >= r.top &&
          y <= r.top + r.height,
      );
      if (isHit) {
        return {
          id: stroke.group.id,
          cids: stroke.group.passages.map((p) => p.view.cid),
          isBusy: isBusy(stroke.group),
        };
      }
    }
    return null;
  };

  // A link inside a stroke keeps its own popover and click
  const isOnLink = (target: EventTarget) =>
    target instanceof Element && !!target.closest('a');

  const handleMouseMove = (e: React.MouseEvent) => {
    // Not while selecting text or working with a selection
    if (active || e.buttons) return;
    const hit = isOnLink(e.target) ? null : strokeAt(e.clientX, e.clientY);
    const id = hit?.id ?? null;
    if (id === hoveredId) return;
    setHoveredId(id);
    if (isPinned) return;
    if (hit && !hit.isBusy) {
      pendingCard.current = hit;
      openDropdown();
    } else {
      closeDropdown();
    }
  };

  const handleMouseLeave = () => {
    setHoveredId(null);
    closeDropdown();
  };

  const handleClick = (e: React.MouseEvent) => {
    if (active || document.getSelection()?.isCollapsed === false) return;
    if (isOnLink(e.target)) return;
    const hit = strokeAt(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.isBusy) {
      togglePanel(hit.id, hit.cids);
      return;
    }
    if (isPinned && cardOpen && cardStroke?.group.id === hit.id) {
      closeCard();
      return;
    }
    pinCard(hit);
  };

  // A pinned card closes on any press outside it; a press on a stroke is
  // left to the click handler
  const cardDropdownRef = useRef<HTMLDivElement>(null);
  const handleOutsidePress = useEffectEvent((e: PointerEvent) => {
    const target = e.target as Element;
    if (!isOnLink(target) && strokeAt(e.clientX, e.clientY)) return;
    if (cardDropdownRef.current?.contains(target)) return;
    // Modals and menus opened from the card, but not the reader's own
    // drawer, which is a portal too
    const portal = target.closest('[data-portal]');
    if (portal && !portal.contains(articleRef.current)) return;
    closeCard();
  });
  useEffect(() => {
    if (!isPinned) return;
    const listener = (e: PointerEvent) => handleOutsidePress(e);
    document.addEventListener('pointerdown', listener);
    return () => document.removeEventListener('pointerdown', listener);
  }, [isPinned]);

  const cardHoverHandlers = isHoverDevice
    ? { onMouseEnter: openDropdown, onMouseLeave: closeDropdown }
    : undefined;

  // Font size and width changes reflow the text out from under the anchor
  useEffect(() => {
    const container = articleRef.current;
    if (!container || activeId === undefined) return;
    const observer = new ResizeObserver(() => {
      setActive(
        (current) =>
          current && {
            ...current,
            passage: {
              ...current.passage,
              rect: rectWithin(current.passage.range, container),
            },
          },
      );
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeId]);

  const close = () => setActive(null);

  const setStage = (next: Stage) =>
    setActive((current) => current && { ...current, stage: next });

  // Async results may land after the user has moved on to another passage
  const updateIfStill = (
    id: number,
    update: (current: ActivePassage) => ActivePassage | null,
  ) =>
    setActive((current) =>
      current?.passage.id === id ? update(current) : current,
    );

  const handleTextSelection = () => {
    // Writing a note owns the passage until it closes
    if (stage === 'note') return;

    const selection = document.getSelection();
    const container = articleRef.current;
    if (!selection || !container) return;

    const selector = textQuoteSelectorFromSelection(selection, container);
    if (!selector) {
      close();
      return;
    }

    const range = selection.getRangeAt(0).cloneRange();
    closeCard();
    passageCount.current += 1;
    setActive({
      stage: 'select',
      passage: {
        id: passageCount.current,
        selector,
        range,
        rect: rectWithin(range, container),
      },
    });
  };

  const annotate = () => {
    if (!active) return;
    const { id, selector } = active.passage;
    setStage('saved');
    document.getSelection()?.removeAllRanges();

    // mutateAsync, not mutate: per-call callbacks are dropped if the reader
    // closes mid-request, and the error must still surface
    addAnnotation
      .mutateAsync({ url: articleUrl, selectors: [selector] })
      .then((saved) => {
        setFreshCardId(saved.annotationCardId);
        updateIfStill(id, (current) => ({
          ...current,
          savedCardId: saved.annotationCardId,
          savedCid: saved.annotationCid,
        }));
      })
      .catch(() => {
        updateIfStill(id, () => null);
        showError('Could not save annotation');
      });
  };

  const undo = () => {
    if (!active?.savedCardId) return;
    const { id } = active.passage;
    removeAnnotation
      .mutateAsync(active.savedCardId)
      .then(() => {
        setFreshCardId(null);
        updateIfStill(id, () => null);
      })
      .catch(() => showError('Could not undo annotation'));
  };

  const content = reader.data?.content ?? '';
  const article = parseReaderContent(content, {
    articleUrl,
    showLinks: settings.showLinks,
    isHoverDevice,
  });

  return (
    <Box
      pos="relative"
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
      }}
    >
      <ScrollArea
        style={{ flex: 1, minWidth: 0 }}
        viewportRef={mergedViewportRef}
        onScrollPositionChange={updateFade}
        styles={{
          viewport: maskImage
            ? { maskImage, WebkitMaskImage: maskImage }
            : undefined,
        }}
      >
        <Container
          size={READER_CONTAINER_SIZE[settings.width]}
          px="xs"
          style={{
            paddingTop: '2rem',
            paddingBottom: '7rem',
            transition: 'max-width 0.25s ease',
          }}
        >
          {reader.isPending && <ReaderArticleSkeleton />}

          {reader.isError && (
            <Stack gap="md">
              <Alert
                icon={<MdErrorOutline size={20} />}
                title="Could not load reader"
                color="red"
                variant="light"
              >
                {reader.error.message}
              </Alert>
              <Button
                variant="default"
                size="sm"
                radius="xl"
                onClick={() => reader.refetch()}
              >
                Try again
              </Button>
            </Stack>
          )}

          {reader.data && (
            <Stack gap="xs">
              {reader.data.siteName && (
                <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                  {reader.data.siteName}
                </Text>
              )}
              {reader.data.title && (
                <Title
                  order={1}
                  style={{ lineHeight: 1.2, fontSize: '1.75rem' }}
                >
                  {reader.data.title}
                </Title>
              )}
              {reader.data.byline && (
                <Text size="sm" c="dimmed" mt={2}>
                  {reader.data.byline}
                </Text>
              )}
              {/* The popover sits beside the article so the article's link
                styles don't reach its buttons */}
              <Box pos="relative" mt="1.5rem">
                <ReaderAnnotationLayer
                  strokes={layout.strokes}
                  freshId={freshGroupId}
                  onFreshEnd={() => setFreshCardId(null)}
                  flash={flash ?? undefined}
                  focusedCid={
                    focusOwner && focus?.card === focusOwner.cids[0]
                      ? focus.cid
                      : null
                  }
                  activeIds={[
                    ...(hoveredId ? [hoveredId] : []),
                    ...(cardOpen && cardStroke ? [cardStroke.group.id] : []),
                    ...(panelStroke ? [panelStroke.group.id] : []),
                  ]}
                  pinnedId={
                    (isPinned && cardOpen && !active
                      ? cardStroke?.group.id
                      : undefined) ?? panelStroke?.group.id
                  }
                />
                <Box
                  component="article"
                  ref={articleRef}
                  className={styles.readerContent}
                  onMouseUp={handleTextSelection}
                  onTouchEnd={handleTextSelection}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={handleMouseLeave}
                  // A press starts a selection, which owns the passage
                  onPointerDown={handleMouseLeave}
                  onClick={handleClick}
                  style={{
                    // Above the strokes
                    position: 'relative',
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: 1.8,
                    color: 'var(--mantine-color-text)',
                    cursor: hoveredId ? 'pointer' : undefined,
                  }}
                >
                  {article}
                </Box>

                {active && (
                  <Popover
                    key={active.passage.id}
                    opened
                    onClose={close}
                    position={stage === 'note' ? 'bottom' : 'top'}
                    withinPortal={false}
                    closeOnClickOutside={stage !== 'note'}
                    closeOnEscape={stage !== 'note'}
                    trapFocus={stage === 'note'}
                    returnFocus={false}
                    radius="lg"
                    shadow="md"
                  >
                    <Popover.Target>
                      <span
                        className={styles.anchor}
                        style={active.passage.rect}
                      />
                    </Popover.Target>
                    <Popover.Dropdown p={stage === 'note' ? 'sm' : 4}>
                      {stage === 'select' && (
                        <SelectionToolbar onAnnotate={annotate} />
                      )}
                      {stage === 'saved' && (
                        <AnnotationSavedBar
                          quote={active.passage.selector.exact}
                          cid={active.savedCid}
                          isSaved={!!savedCardId}
                          isUndoing={removeAnnotation.isPending}
                          onAddNote={() => setStage('note')}
                          onUndo={undo}
                          onDismiss={close}
                        />
                      )}
                      {stage === 'note' && savedCardId && (
                        <AnnotationNoteForm
                          url={articleUrl}
                          annotationCardId={savedCardId}
                          onClose={close}
                        />
                      )}
                    </Popover.Dropdown>
                  </Popover>
                )}

                {cardTarget && cardStroke && cardRect && (
                  <Popover
                    opened={cardOpen && !active}
                    onClose={closeCard}
                    closeOnClickOutside={false}
                    position="bottom"
                    width={340}
                    withinPortal={false}
                    returnFocus={false}
                    radius="lg"
                    shadow="md"
                    // Hiding must not unmount the card's open modals
                    keepMounted
                    keepMountedMode="display-none"
                    middlewares={{ flip: true, shift: true }}
                    styles={{
                      dropdown: {
                        maxWidth: 'calc(100vw - 2 * var(--mantine-spacing-md))',
                      },
                    }}
                  >
                    <Popover.Target>
                      <span className={styles.anchor} style={cardRect} />
                    </Popover.Target>
                    <Popover.Dropdown
                      ref={cardDropdownRef}
                      p="sm"
                      // Working in the card, such as editing a note, keeps it
                      // from closing on mouse-out
                      onPointerDown={() =>
                        setCard(
                          (current) =>
                            current && { ...current, mode: 'pinned' },
                        )
                      }
                      {...cardHoverHandlers}
                    >
                      <ReaderAnnotationCard
                        key={cardTarget.cids[0]}
                        group={cardStroke.group}
                        text={layout.text}
                        myId={myId}
                        onClose={closeCard}
                        onFocusPassage={(cid) =>
                          setFocus({ card: cardTarget.cids[0], cid })
                        }
                      />
                    </Popover.Dropdown>
                  </Popover>
                )}
              </Box>
            </Stack>
          )}
        </Container>
      </ScrollArea>
      <ReaderAnnotationPanel
        opened={!!panelStroke}
        targetKey={panel ? `${panel.target.cids[0]}:${panel.seq}` : undefined}
        group={shownPanelStroke?.group}
        text={layout.text}
        myId={myId}
        onClose={() => changePanel(null)}
        onFocusPassage={(cid) =>
          panel && setFocus({ card: panel.target.cids[0], cid })
        }
      />
      <ReaderAnnotationRail
        ticks={layout.hasRailRoom ? layout.ticks : []}
        onSelect={selectTick}
        viewportRef={viewportRef}
      />
    </Box>
  );
}

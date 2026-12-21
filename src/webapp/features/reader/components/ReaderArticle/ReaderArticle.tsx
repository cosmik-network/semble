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
  type Dispatch,
  type SetStateAction,
} from 'react';
import type { AnnotationView, TextQuoteSelector } from '@semble/types';
import { BsExclamation } from 'react-icons/bs';
import type { ReaderContent } from '@/app/api/reader/route';
import { useAuth } from '@/hooks/useAuth';
import { useScrollFade } from '@/hooks/useScrollFade';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { isForbiddenApiError } from '@/api-client/errors';
import { buildTextIndex, textRects } from '../../lib/anchorTextQuote';
import {
  groupAnnotations,
  type AnnotationGroup,
  type AnnotationVisibility,
} from '../../lib/annotationGroups';
import { parseReaderContent } from '../../lib/parseReaderContent';
import { textQuoteSelectorFromSelection } from '../../lib/textQuoteSelectorFromSelection';
import { usePassageHighlight } from '../../lib/usePassageHighlight';
import {
  usePassageHover,
  type PassageStop,
  type PointedPassages,
} from '../../lib/usePassageHover';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import AnnotationSavedBar from '../AnnotationSavedBar/AnnotationSavedBar';
import PassageActions from '../PassageActions/PassageActions';
import ReaderAnnotationPanel, {
  type AnnotationPanelState,
} from '../ReaderAnnotationPanel/ReaderAnnotationPanel';
import ReaderAnnotationLayer, {
  ReaderAnnotationRail,
  passageRectsOf,
  type RailTick,
  type LineRect,
  type Stroke,
} from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import ReaderAnnotatorMarks, {
  MARKS_WIDTH,
} from '../ReaderAnnotatorMarks/ReaderAnnotatorMarks';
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
  /** Passages not found in the article, listed apart in the panel */
  unanchored: AnnotationGroup[];
  ticks: RailTick[];
  /** Whether the margin beside the text fits the rail */
  hasRailRoom: boolean;
  /** Whether the other margin fits the annotators' avatars */
  hasMarksRoom: boolean;
}

const EMPTY_LAYOUT: AnnotationLayout = {
  text: '',
  strokes: [],
  unanchored: [],
  ticks: [],
  hasRailRoom: false,
  hasMarksRoom: false,
};

const RAIL_WIDTH = 24;

// Room a passage's actions need above its first line
const ACTIONS_ROOM = 96;

// Where the panel sits beside the article rather than over it
const WIDE_SCREEN = '(min-width: 48em)';

/** A stroke by its passages, which outlive re-measures and merges */
interface StrokeTarget {
  cids: string[];
}

interface ActivePassage {
  passage: Passage;
  stage: Stage;
  savedCardId?: string;
  savedCid?: string;
}

// Relative to the stroke layer, whose box the anchor is positioned in, so
// the anchor scrolls with the text
function rectWithin(range: Range, layer: HTMLElement) {
  const rect = range.getBoundingClientRect();
  const layerRect = layer.getBoundingClientRect();
  return {
    top: rect.top - layerRect.top,
    left: rect.left - layerRect.left,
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
  onAnnotationVisibilityChange: (visibility: AnnotationVisibility) => void;
  /** Shared with the toolbar's annotations button */
  annotationPanel: AnnotationPanelState;
  onAnnotationPanelChange: Dispatch<SetStateAction<AnnotationPanelState>>;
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
  // Strokes and the anchor are positioned in this box, so they're measured
  // from it rather than from the article
  const layerRef = useRef<HTMLDivElement>(null);
  const passageCount = useRef(0);
  // Whether the current press began in the article's text
  const pressedInArticle = useRef(false);
  const [active, setActive] = useState<ActivePassage | null>(null);
  const addAnnotation = useAddAnnotation();
  const removeAnnotation = useRemoveCardFromLibrary();

  const stage = active?.stage;
  const activeId = active?.passage.id;
  const savedCardId = active?.savedCardId;

  const [layout, setLayout] = useState(EMPTY_LAYOUT);
  const measure = useEffectEvent(() => {
    const container = articleRef.current;
    const layer = layerRef.current;
    if (!container || !layer || !props.annotations?.length) {
      setLayout(EMPTY_LAYOUT);
      return;
    }
    const index = buildTextIndex(container);
    const { groups, unanchored } = groupAnnotations(
      index,
      props.annotations,
      myId,
      props.annotationVisibility,
    );
    const box = layer.getBoundingClientRect();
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
      setLayout({ ...EMPTY_LAYOUT, text: index.text, strokes, unanchored });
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
      unanchored,
      ticks,
      hasRailRoom: box.left - viewportBox.left >= RAIL_WIDTH,
      hasMarksRoom: viewportBox.right - box.right >= MARKS_WIDTH,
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
    const layer = layerRef.current;
    const stroke = layout.strokes.find((s) => s.group.id === id);
    if (!viewport || !layer || !stroke?.rects.length) return;
    const contentTop =
      layer.getBoundingClientRect().top -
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

  // The passage under the pointer, or a whole stroke from its avatars
  const [hovered, setHovered] = useState<{ id: string; cid?: string } | null>(
    null,
  );
  const hover = usePassageHover();
  const openActionsCid = hover.open?.stops[hover.open.index].cid;
  const openActionsStroke = openActionsCid
    ? layout.strokes.find((stroke) =>
        stroke.group.passages.some((p) => p.view.cid === openActionsCid),
      )
    : undefined;
  // The passage the panel is pointing at in a merged stroke, painted solid
  const [focus, setFocus] = useState<{ card: string; cid: string | null }>();

  // The panel lists the page's passages or shows one stroke's. Its stroke
  // outlives closing, so the panel keeps its content while it animates out
  const panel = props.annotationPanel;
  const setPanel = props.onAnnotationPanelChange;
  const panelCids = panel.cids;
  const shownPanelStroke = panelCids
    ? layout.strokes.find((stroke) =>
        stroke.group.passages.some((p) => panelCids.includes(p.view.cid)),
      )
    : undefined;
  const panelStroke = panel.opened ? shownPanelStroke : undefined;
  const panelTarget = panelStroke && panelCids ? { cids: panelCids } : null;
  // A passage not found in the article opens with no stroke to point at
  const shownPanelGroup =
    shownPanelStroke?.group ??
    (panelCids
      ? layout.unanchored.find((group) =>
          group.passages.some((p) => panelCids.includes(p.view.cid)),
        )
      : undefined);
  // A stroke that's gone leaves the panel on the page's list, forgotten so
  // the panel can't jump back to it when the stroke returns
  const isPanelStrokeGone = !!panelCids && !shownPanelGroup;
  useEffect(() => {
    if (isPanelStrokeGone) setPanel((current) => ({ ...current, cids: null }));
  }, [isPanelStrokeGone, setPanel]);

  const changePanel = (target: StrokeTarget | null) => {
    setPanel((current) =>
      target
        ? { opened: true, cids: target.cids, seq: current.seq + 1 }
        : { ...current, opened: false },
    );
    setFocus(undefined);
  };

  const showPageList = () => {
    setPanel((current) => ({ ...current, cids: null, seq: current.seq + 1 }));
    setFocus(undefined);
  };

  const togglePanel = (id: string, cids: string[]) => {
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
    if (stroke) {
      changePanel({ cids: stroke.group.passages.map((p) => p.view.cid) });
    }
  };

  const selectFromList = (id: string) => {
    const unanchored = layout.unanchored.find((group) => group.id === id);
    if (unanchored) {
      changePanel({ cids: unanchored.passages.map((p) => p.view.cid) });
      return;
    }
    selectTick(id);
  };

  const strokeAt = (
    clientX: number,
    clientY: number,
  ): (StrokeTarget & { id: string; pointed: PointedPassages }) | null => {
    const layer = layerRef.current;
    if (!layer) return null;
    const box = layer.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    for (const stroke of layout.strokes) {
      const under = stroke.group.passages
        .map((passage) => ({
          passage,
          rects: passageRectsOf(stroke, passage.view.cid),
        }))
        .map((entry) => ({
          ...entry,
          line: entry.rects.findIndex(
            (r) =>
              x >= r.left &&
              x <= r.left + r.width &&
              y >= r.top &&
              y <= r.top + r.height,
          ),
        }))
        .filter((entry) => entry.line !== -1)
        // The shortest is the one hardest to point at any other way
        .sort(
          (a, b) =>
            a.passage.end -
              a.passage.start -
              (b.passage.end - b.passage.start) ||
            Number(!!b.passage.myCardId) - Number(!!a.passage.myCardId),
        );
      const target = under[0];
      if (target) {
        // Above the passage, unless its start is scrolled out of view
        const viewportTop =
          viewportRef.current?.getBoundingClientRect().top ?? 0;
        const hasRoom =
          box.top + target.rects[0].top - viewportTop >= ACTIONS_ROOM;
        return {
          id: stroke.group.id,
          cids: stroke.group.passages.map((p) => p.view.cid),
          pointed: {
            stops: under.flatMap(({ passage: { view } }): PassageStop[] => {
              // Hidden ones aren't offered, as on the strokes
              const mine = props.annotationVisibility.mine
                ? view.annotationCards.filter((card) => card.userId === myId)
                : [];
              return mine.length
                ? mine.map((card) => ({ cid: view.cid, cardId: card.cardId }))
                : [{ cid: view.cid }];
            }),
            anchor: {
              cid: target.passage.view.cid,
              line: hasRoom ? 0 : target.line,
              left: x - 24,
            },
          },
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
    // On touch, tapping opens the panel, which has the same actions
    if (isHoverDevice) hover.point(hit?.pointed ?? null);
    const cid = hit?.pointed.stops[0].cid;
    if (hit?.id === hovered?.id && cid === hovered?.cid) return;
    setHovered(hit && { id: hit.id, cid });
  };

  const handleMouseLeave = () => {
    setHovered(null);
    hover.point(null);
  };

  const isWritingNote = stage === 'note' || hover.open?.stage === 'note';

  // A press starts a selection, which owns the passage
  const handlePointerDown = () => {
    setHovered(null);
    if (!isWritingNote) hover.dismiss();
  };

  const handleClick = (e: React.MouseEvent) => {
    if (active || isWritingNote) return;
    if (document.getSelection()?.isCollapsed === false) return;
    if (isOnLink(e.target)) return;
    const hit = strokeAt(e.clientX, e.clientY);
    if (hit) togglePanel(hit.id, hit.cids);
  };

  // Font size and width changes reflow the text out from under the anchor
  useEffect(() => {
    const container = articleRef.current;
    const layer = layerRef.current;
    if (!container || !layer || activeId === undefined) return;
    const observer = new ResizeObserver(() => {
      setActive(
        (current) =>
          current && {
            ...current,
            passage: {
              ...current.passage,
              rect: rectWithin(current.passage.range, layer),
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
    if (isWritingNote) return;

    const selection = document.getSelection();
    const container = articleRef.current;
    const layer = layerRef.current;
    if (!selection || !container || !layer) return;

    const selector = textQuoteSelectorFromSelection(selection, container);
    if (!selector) {
      close();
      return;
    }

    const range = selection.getRangeAt(0).cloneRange();
    passageCount.current += 1;
    setActive({
      stage: 'select',
      passage: {
        id: passageCount.current,
        selector,
        range,
        rect: rectWithin(range, layer),
      },
    });
  };

  // A drag that starts in the text can end in the margin beside it, where the
  // article's own mouseup never fires; the document catches those releases
  const selectFromRelease = useEffectEvent(() => handleTextSelection());
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      pressedInArticle.current =
        e.target instanceof Node && !!articleRef.current?.contains(e.target);
    };
    const onMouseUp = (e: MouseEvent) => {
      // Releases inside the article reach its own mouseup handler
      if (e.target instanceof Node && articleRef.current?.contains(e.target)) {
        return;
      }
      if (!pressedInArticle.current) return;
      selectFromRelease();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('mouseup', onMouseUp, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('mouseup', onMouseUp, true);
    };
  }, [selectFromRelease]);

  // Chrome collapses a click inside the selection only after mouseup, so the
  // article's handler still sees the selection and keeps the button alive
  // over plain text; closing on the collapse clears it
  useEffect(() => {
    if (stage !== 'select') return;
    const onSelectionChange = () => {
      const selection = document.getSelection();
      if (!selection || selection.isCollapsed) setActive(null);
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () =>
      document.removeEventListener('selectionchange', onSelectionChange);
  }, [stage]);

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
      .catch((error: unknown) => {
        updateIfStill(id, () => null);
        // A scope rejection already gets the global reconnect prompt; a
        // second "could not save" toast on top of it is noise.
        if (isForbiddenApiError(error)) return;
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
                  ref={layerRef}
                  strokes={layout.strokes}
                  freshId={freshGroupId}
                  onFreshEnd={() => setFreshCardId(null)}
                  flash={flash ?? undefined}
                  focusedCids={[
                    openActionsCid,
                    hovered?.cid,
                    panelTarget && focus?.card === panelTarget.cids[0]
                      ? focus.cid
                      : null,
                  ].filter((cid): cid is string => !!cid)}
                  activeIds={[
                    ...(hovered ? [hovered.id] : []),
                    ...(openActionsStroke ? [openActionsStroke.group.id] : []),
                    ...(panelStroke ? [panelStroke.group.id] : []),
                  ]}
                  pinnedId={panelStroke?.group.id}
                />
                <Box
                  component="article"
                  ref={articleRef}
                  className={styles.readerContent}
                  onMouseUp={handleTextSelection}
                  onTouchEnd={handleTextSelection}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={handleMouseLeave}
                  onPointerDown={handlePointerDown}
                  onClick={handleClick}
                  style={{
                    // Above the strokes
                    position: 'relative',
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: 1.8,
                    color: 'var(--mantine-color-text)',
                    cursor: hovered ? 'pointer' : undefined,
                  }}
                >
                  {article}
                </Box>
                {layout.hasMarksRoom && (
                  <ReaderAnnotatorMarks
                    strokes={layout.strokes}
                    onSelect={({ group }) =>
                      togglePanel(
                        group.id,
                        group.passages.map((p) => p.view.cid),
                      )
                    }
                    onHover={(id) => setHovered(id ? { id } : null)}
                  />
                )}

                <PassageActions
                  hover={hover}
                  strokes={layout.strokes}
                  visibility={props.annotationVisibility}
                  viewportRef={viewportRef}
                />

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
              </Box>
            </Stack>
          )}
        </Container>
      </ScrollArea>
      <ReaderAnnotationPanel
        opened={panel.opened}
        targetKey={`${shownPanelGroup ? panelCids?.[0] : 'page'}:${panel.seq}`}
        group={shownPanelGroup}
        groups={layout.strokes.map((stroke) => stroke.group)}
        unanchored={layout.unanchored}
        text={layout.text}
        myId={myId}
        articleUrl={articleUrl}
        visibility={props.annotationVisibility}
        onVisibilityChange={props.onAnnotationVisibilityChange}
        onSelect={selectFromList}
        onBack={showPageList}
        onClose={() => changePanel(null)}
        onFocusPassage={(cid) =>
          panelCids && setFocus({ card: panelCids[0], cid })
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

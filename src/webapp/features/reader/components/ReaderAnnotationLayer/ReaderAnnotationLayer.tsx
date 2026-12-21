import { Suspense, useEffect, useState, type Ref, type RefObject } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useSuspenseQueries } from '@tanstack/react-query';
import { Avatar, Group, Skeleton, Text, Tooltip } from '@mantine/core';
import type { User } from '@semble/types';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getLibrariesForAnnotation } from '@/features/cards/lib/dal';
import type { AnnotationGroup } from '../../lib/annotationGroups';
import styles from './ReaderAnnotationLayer.module.css';

export interface LineRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** A group's line boxes, relative to the article */
export interface Stroke {
  group: AnnotationGroup;
  rects: LineRect[];
  /** Each passage's own line boxes, for a merged group */
  passageRects?: Record<string, LineRect[]>;
}

/** One passage's line boxes, alone in its stroke or merged into it */
export const passageRectsOf = (stroke: Stroke, cid: string): LineRect[] =>
  stroke.passageRects ? (stroke.passageRects[cid] ?? []) : stroke.rects;

const STAGGER_BUDGET_MS = 240;

/** A passage's colour as a Mantine colour, for bars beside quoted text */
export const passageColor = (isMine: boolean) =>
  isMine
    ? 'light-dark(var(--mantine-color-yellow-3), var(--mantine-color-yellow-4))'
    : 'blue.3';

export const strokeClass = (isMine: boolean) =>
  isMine ? styles.mine : styles.others;

export default function ReaderAnnotationLayer({
  ref,
  ...props
}: {
  ref?: Ref<HTMLDivElement>;
  strokes: Stroke[];
  /** A stroke whose card is pinned or whose panel is open, painted solid */
  pinnedId?: string;
  /** Hovered or open strokes, painted solid with their annotation count */
  activeIds?: string[];
  /** A just-saved stroke, drawn in line by line */
  freshId?: string;
  onFreshEnd?: () => void;
  /** A stroke just jumped to from the rail; a new count replays the flash */
  flash?: { id: string; count: number };
  /** Passages painted solid inside their merged strokes; the first one in a
   * stroke wins */
  focusedCids?: string[];
}) {
  return (
    <div ref={ref} className={styles.layer} aria-hidden>
      {props.strokes.map((stroke) => {
        const last = stroke.rects.at(-1);
        const isFlashing = stroke.group.id === props.flash?.id;
        const isFresh = stroke.group.id === props.freshId;
        const focusedCid = props.focusedCids?.find(
          (cid) => stroke.passageRects?.[cid],
        );
        const focusRects = focusedCid
          ? stroke.passageRects?.[focusedCid]
          : undefined;
        return (
          <div
            key={
              isFlashing
                ? `${stroke.group.id}:${props.flash?.count}`
                : stroke.group.id
            }
            className={strokeClass(stroke.group.isMine)}
          >
            {stroke.rects.map((rect, i) => (
              <span
                key={i}
                onAnimationEnd={
                  isFresh && i === stroke.rects.length - 1
                    ? props.onFreshEnd
                    : undefined
                }
                className={[
                  styles.bar,
                  (stroke.group.id === props.pinnedId ||
                    props.activeIds?.includes(stroke.group.id)) &&
                    !focusRects &&
                    styles.solid,
                  isFresh && styles.fresh,
                  isFlashing && styles.flash,
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={
                  {
                    ...rect,
                    // Long passages share a fixed budget, so they finish as
                    // quickly as short ones
                    '--delay': `${i * Math.min(80, STAGGER_BUDGET_MS / stroke.rects.length)}ms`,
                  } as React.CSSProperties
                }
              />
            ))}
            {focusRects?.map((rect, i) => (
              <span
                key={`focus-${i}`}
                className={`${styles.bar} ${styles.solid}`}
                style={rect}
              />
            ))}
            {last &&
              stroke.group.count > 1 &&
              props.activeIds?.includes(stroke.group.id) && (
                <span
                  className={styles.chip}
                  style={{
                    top: last.top - 8,
                    left: last.left + last.width - 4,
                  }}
                >
                  {stroke.group.count}
                </span>
              )}
          </div>
        );
      })}
    </div>
  );
}

export interface RailTick {
  id: string;
  isMine: boolean;
  /** Position along the scroll height, 0 to 1 */
  fraction: number;
  /** Where the stroke ends along the scroll height, 0 to 1 */
  endFraction: number;
  /** The passages merged into this stroke, to look up who annotated them */
  passages: { url: string; exact: string }[];
  count: number;
}

const PREVIEW_AVATARS = 3;

function RailPreview(props: { tick: Pick<RailTick, 'passages' | 'count'> }) {
  const results = useSuspenseQueries({
    queries: props.tick.passages.map((passage) => ({
      queryKey: cardKeys.annotationLibrariesPreview(passage.url, passage.exact),
      queryFn: () =>
        getLibrariesForAnnotation(passage.url, passage.exact, { limit: 10 }),
    })),
  });

  const users = new Map<string, User>();
  for (const result of results) {
    for (const entry of result.data.libraries) {
      users.set(entry.user.id, entry.user);
    }
  }
  const people = Array.from(users.values());
  const total = Math.max(props.tick.count, people.length);

  return (
    <Group gap={8} wrap="nowrap">
      <Avatar.Group spacing={6}>
        {people.slice(0, PREVIEW_AVATARS).map((user) => (
          <Avatar
            key={user.id}
            src={user.avatarUrl?.replace('avatar', 'avatar_thumbnail')}
            alt=""
            size={22}
          />
        ))}
      </Avatar.Group>
      <Text size="xs" fw={600} c="bright">
        {total} {total === 1 ? 'annotation' : 'annotations'}
      </Text>
    </Group>
  );
}

function RailPreviewFallback(props: { count: number }) {
  return (
    <Text size="xs" c="dimmed">
      {props.count} {props.count === 1 ? 'annotation' : 'annotations'}
    </Text>
  );
}

const tickLabel = (count: number) =>
  `Go to annotation by ${count} ${count === 1 ? 'person' : 'people'}`;

function TickTooltip(props: {
  tick: Pick<RailTick, 'passages' | 'count'>;
  children: React.ReactElement;
}) {
  return (
    <Tooltip
      position="right"
      offset={10}
      multiline
      w="max-content"
      maw={280}
      openDelay={80}
      withinPortal={false}
      events={{ hover: true, focus: true, touch: false }}
      classNames={{ tooltip: styles.preview }}
      label={
        <ErrorBoundary
          fallback={<RailPreviewFallback count={props.tick.count} />}
        >
          <Suspense fallback={<Skeleton h={10} w={120} radius="xl" my={4} />}>
            <RailPreview tick={props.tick} />
          </Suspense>
        </ErrorBoundary>
      }
    >
      {props.children}
    </Tooltip>
  );
}

export function ReaderAnnotationRail(props: {
  ticks: RailTick[];
  onSelect: (id: string) => void;
  viewportRef: RefObject<HTMLDivElement | null>;
}) {
  // The part of the page on screen, so the ticks read as a map of it
  const [view, setView] = useState({ top: 0, height: 1 });
  const hasTicks = props.ticks.length > 0;

  useEffect(() => {
    const viewport = props.viewportRef.current;
    if (!viewport || !hasTicks) return;
    const update = () =>
      setView({
        top: viewport.scrollTop / viewport.scrollHeight,
        height: viewport.clientHeight / viewport.scrollHeight,
      });
    update();
    viewport.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    if (viewport.firstElementChild) {
      observer.observe(viewport.firstElementChild);
    }
    return () => {
      viewport.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [props.viewportRef, hasTicks]);

  if (!hasTicks) return null;

  const viewEnd = view.top + Math.min(view.height, 1);

  return (
    <nav className={styles.rail} aria-label="Annotations on this page">
      {props.ticks.map((tick) => {
        const inView = tick.endFraction > view.top && tick.fraction < viewEnd;
        return (
          <TickTooltip key={tick.id} tick={tick}>
            <button
              type="button"
              className={`${styles.tick} ${strokeClass(tick.isMine)}`}
              data-in-view={inView || undefined}
              style={{ top: `${Math.min(tick.fraction, 0.995) * 100}%` }}
              aria-label={tickLabel(tick.count)}
              onClick={() => props.onSelect(tick.id)}
            />
          </TickTooltip>
        );
      })}
    </nav>
  );
}

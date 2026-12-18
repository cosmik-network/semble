import { useEffect, useRef, useState } from 'react';

// As the article's link popovers
const OPEN_DELAY = 300;
const CLOSE_DELAY = 200;

/** One thing the actions can apply to: a passage, or one of the viewer's own
 * annotations on it */
export interface PassageStop {
  cid: string;
  cardId?: string;
}

const keyOf = (stops: PassageStop[]) =>
  stops.map((stop) => `${stop.cid}:${stop.cardId ?? ''}`).join();

/** The passages under the pointer, and where their actions open */
export interface PointedPassages {
  /** Most specific passage first */
  stops: PassageStop[];
  /** Fixed while open, so stepping through the stops doesn't move the
   * buttons out from under the pointer */
  anchor: { cid: string; line: number; left: number };
}

export type PassageActionStage = 'actions' | 'note';

export interface OpenPassageActions extends PointedPassages {
  /** Which of `stops` the actions apply to */
  index: number;
  stage: PassageActionStage;
  /** Tells one opening from the next */
  seq: number;
}

/**
 * Opens a passage's actions once the pointer rests on it. Crossing other
 * passages on the way to the actions doesn't switch them, and writing a note
 * holds them open.
 */
export function usePassageHover() {
  const [open, setOpen] = useState<OpenPassageActions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointedKey = useRef<string | null>(null);
  const isHeld = !!open && open.stage !== 'actions';

  useEffect(() => () => clearTimeout(timer.current), []);

  const closeSoon = () => {
    timer.current = setTimeout(() => setOpen(null), CLOSE_DELAY);
  };

  const point = (target: PointedPassages | null) => {
    const key = target ? keyOf(target.stops) : null;
    if (key === pointedKey.current) return;
    pointedKey.current = key;
    if (isHeld) return;
    clearTimeout(timer.current);
    if (!target) {
      closeSoon();
      return;
    }
    // Back on the passage whose actions are still open
    if (open && keyOf(open.stops) === key) return;
    timer.current = setTimeout(
      () =>
        setOpen((current) => ({
          ...target,
          index: 0,
          stage: 'actions',
          seq: (current?.seq ?? 0) + 1,
        })),
      OPEN_DELAY,
    );
  };

  /** The pointer reached the actions */
  const enter = () => {
    clearTimeout(timer.current);
    pointedKey.current = null;
  };

  const leave = () => {
    clearTimeout(timer.current);
    if (!isHeld) closeSoon();
  };

  /** Closes until the pointer leaves the passage and comes back */
  const dismiss = () => {
    clearTimeout(timer.current);
    setOpen(null);
  };

  const step = (delta: number) =>
    setOpen(
      (current) =>
        current && {
          ...current,
          index:
            (current.index + delta + current.stops.length) %
            current.stops.length,
        },
    );

  const setStage = (stage: PassageActionStage) =>
    setOpen((current) => current && { ...current, stage });

  return { open, point, enter, leave, dismiss, step, setStage };
}

export type PassageHover = ReturnType<typeof usePassageHover>;

import type { AnnotationView } from '@semble/types';
import { anchorTextQuote, type TextIndex } from './anchorTextQuote';

export interface AnnotationVisibility {
  mine: boolean;
  others: boolean;
}

export interface AnchoredPassage {
  view: AnnotationView;
  start: number;
  end: number;
  /** The viewer's card on this passage */
  myCardId?: string;
}

/** Overlapping passages merged into one stroke */
export interface AnnotationGroup {
  id: string;
  start: number;
  end: number;
  passages: AnchoredPassage[];
  isMine: boolean;
  /** Annotations across every passage */
  count: number;
}

export function groupAnnotations(
  index: TextIndex,
  views: AnnotationView[],
  myId: string | undefined,
  visibility: AnnotationVisibility,
): AnnotationGroup[] {
  const passages: AnchoredPassage[] = [];
  for (const view of views) {
    const selector = view.selectors.find((s) => s.type === 'TextQuoteSelector');
    if (!selector) continue;
    const myCardId = myId
      ? view.annotationCards.find((card) => card.userId === myId)?.cardId
      : undefined;
    if (myCardId ? !visibility.mine : !visibility.others) continue;
    const match = anchorTextQuote(index, selector);
    if (match) passages.push({ view, ...match, myCardId });
  }

  passages.sort((a, b) => a.start - b.start || a.end - b.end);

  const groups: AnnotationGroup[] = [];
  for (const passage of passages) {
    const last = groups.at(-1);
    if (last && passage.start < last.end) {
      last.end = Math.max(last.end, passage.end);
      last.passages.push(passage);
      last.isMine ||= !!passage.myCardId;
      last.count += passage.view.libraryCount;
      last.id += `+${passage.view.cid}`;
    } else {
      groups.push({
        id: passage.view.cid,
        start: passage.start,
        end: passage.end,
        passages: [passage],
        isMine: !!passage.myCardId,
        count: passage.view.libraryCount,
      });
    }
  }
  return groups;
}

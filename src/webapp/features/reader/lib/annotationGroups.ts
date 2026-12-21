import type { AnnotationView } from '@semble/types';
import { anchorTextQuote, normalize, type TextIndex } from './anchorTextQuote';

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
  /** Note-bearing cards across every passage — from each view's capped
   * notes-first preview, so exact unless a passage has more notes than that */
  noteCount: number;
  /** Others first, then the viewer. From each view's capped preview, so
   * possibly short of annotatorCount */
  annotatorIds: string[];
  annotatorCount: number;
}

const noteCountOf = (view: AnnotationView) =>
  view.annotationCards.filter((card) => card.note).length;

export function annotatorsOf(
  passages: AnchoredPassage[],
  myId: string | undefined,
  visibility: AnnotationVisibility,
) {
  const ids = new Set<string>();
  let unlisted = 0;
  for (const { view } of passages) {
    const viewIds = new Set(view.annotationCards.map((card) => card.userId));
    viewIds.forEach((id) => ids.add(id));
    // People past the preview may repeat across passages, so take the most
    // any one passage leaves out rather than the sum
    unlisted = Math.max(unlisted, view.libraryCount - viewIds.size);
  }
  const hasMe = !!myId && ids.delete(myId) && visibility.mine;
  const annotatorIds = [
    ...(visibility.others ? Array.from(ids) : []),
    ...(hasMe ? [myId] : []),
  ];
  return {
    annotatorIds,
    annotatorCount: annotatorIds.length + (visibility.others ? unlisted : 0),
  };
}

export interface GroupedAnnotations {
  /** Strokes on the article, in reading order */
  groups: AnnotationGroup[];
  /** Passages whose quote isn't in the article, merged by quote, with no
   * place in its text */
  unanchored: AnnotationGroup[];
}

export function groupAnnotations(
  index: TextIndex,
  views: AnnotationView[],
  myId: string | undefined,
  visibility: AnnotationVisibility,
): GroupedAnnotations {
  type DraftGroup = Omit<AnnotationGroup, 'annotatorIds' | 'annotatorCount'>;
  const passages: AnchoredPassage[] = [];
  const unanchored = new Map<string, DraftGroup>();
  for (const view of views) {
    const selector = view.selectors.find((s) => s.type === 'TextQuoteSelector');
    if (!selector) continue;
    const ownCardId = myId
      ? view.annotationCards.find((card) => card.userId === myId)?.cardId
      : undefined;
    const hasOthers =
      view.libraryCount > (ownCardId ? 1 : 0) ||
      view.annotationCards.some((card) => card.userId !== myId);
    const showMine = !!ownCardId && visibility.mine;
    if (!showMine && !(hasOthers && visibility.others)) continue;
    const match = anchorTextQuote(index, selector);
    // With yours hidden, a shared passage shows as others' only
    const myCardId = showMine ? ownCardId : undefined;
    if (match) {
      passages.push({ view, ...match, myCardId });
      continue;
    }
    // Same quote, different context: one row, as overlaps make one stroke
    const quote = normalize(selector.exact);
    const passage = { view, start: 0, end: 0, myCardId };
    const same = unanchored.get(quote);
    if (same) {
      same.passages.push(passage);
      same.isMine ||= !!myCardId;
      same.count += view.libraryCount;
      same.noteCount += noteCountOf(view);
      same.id += `+${view.cid}`;
    } else {
      unanchored.set(quote, {
        id: view.cid,
        start: 0,
        end: 0,
        passages: [passage],
        isMine: !!myCardId,
        count: view.libraryCount,
        noteCount: noteCountOf(view),
      });
    }
  }

  passages.sort((a, b) => a.start - b.start || a.end - b.end);

  const groups: DraftGroup[] = [];
  for (const passage of passages) {
    const last = groups.at(-1);
    if (last && passage.start < last.end) {
      last.end = Math.max(last.end, passage.end);
      last.passages.push(passage);
      last.isMine ||= !!passage.myCardId;
      last.count += passage.view.libraryCount;
      last.noteCount += noteCountOf(passage.view);
      last.id += `+${passage.view.cid}`;
    } else {
      groups.push({
        id: passage.view.cid,
        start: passage.start,
        end: passage.end,
        passages: [passage],
        isMine: !!passage.myCardId,
        count: passage.view.libraryCount,
        noteCount: noteCountOf(passage.view),
      });
    }
  }
  const withAnnotators = (group: DraftGroup): AnnotationGroup => ({
    ...group,
    ...annotatorsOf(group.passages, myId, visibility),
  });
  return {
    groups: groups.map(withAnnotators),
    unanchored: Array.from(unanchored.values(), withAnnotators),
  };
}

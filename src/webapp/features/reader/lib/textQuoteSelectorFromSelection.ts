import type { TextQuoteSelector } from '@semble/types';
import { buildTextIndex, type TextIndex } from './anchorTextQuote';

/** How much surrounding text to capture as prefix/suffix for disambiguation */
export const SELECTOR_CONTEXT_LENGTH = 32;

/** Selections shorter than this (after collapsing whitespace) are ignored */
const MIN_SELECTION_LENGTH = 3;

/**
 * The range's [start, end) in index characters. A character is in the range
 * when the point before it is at or past the start, and the point after it
 * is not past the end (comparePoint counts both boundaries as inside).
 */
function rangeInIndex(index: TextIndex, range: Range) {
  const firstWhere = (test: (i: number) => boolean) => {
    let lo = 0;
    let hi = index.text.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (test(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  const node = (i: number) => index.nodes[index.nodeAt[i]];
  return {
    start: firstWhere(
      (i) => range.comparePoint(node(i), index.offsetAt[i]) >= 0,
    ),
    end: firstWhere((i) => {
      const after = Math.min(index.offsetAt[i] + 1, node(i).length);
      return range.comparePoint(node(i), after) > 0;
    }),
  };
}

/**
 * Builds a W3C text quote selector from the user's current text selection,
 * valid only if the selection is inside `container`. Returns null for
 * collapsed, too-short, or out-of-container selections.
 */
export function textQuoteSelectorFromSelection(
  selection: Selection,
  container: HTMLElement,
): TextQuoteSelector | null {
  if (selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  if (range.collapsed) return null;

  // Node.CONTAINMENT works for text nodes and elements alike
  if (!container.contains(range.commonAncestorContainer)) return null;

  const exact = selection.toString().trim();
  if (exact.replace(/\s+/g, ' ').trim().length < MIN_SELECTION_LENGTH) {
    return null;
  }

  // Context comes from the same index anchoring reads, so block boundaries
  // count as a space on both sides
  const index = buildTextIndex(container);
  const { start, end } = rangeInIndex(index, range);
  const prefix = index.text
    .slice(0, start)
    .trimEnd()
    .slice(-SELECTOR_CONTEXT_LENGTH)
    .trimStart();
  const suffix = index.text
    .slice(end)
    .trimStart()
    .slice(0, SELECTOR_CONTEXT_LENGTH)
    .trimEnd();

  return {
    type: 'TextQuoteSelector',
    exact,
    prefix: prefix || undefined,
    suffix: suffix || undefined,
  };
}

import type { TextQuoteSelector } from '@semble/types';

/** How much surrounding text to capture as prefix/suffix for disambiguation */
export const SELECTOR_CONTEXT_LENGTH = 32;

/** Selections shorter than this (after collapsing whitespace) are ignored */
const MIN_SELECTION_LENGTH = 3;

function rangeText(
  container: HTMLElement,
  setup: (range: Range) => void,
): string {
  try {
    const range = document.createRange();
    range.selectNodeContents(container);
    setup(range);
    // Collapse whitespace so the context matches the backend's
    // normalizeQuotedText comparison rule
    return range.toString().replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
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

  const prefix = rangeText(container, (r) =>
    r.setEnd(range.startContainer, range.startOffset),
  ).slice(-SELECTOR_CONTEXT_LENGTH);

  const suffix = rangeText(container, (r) =>
    r.setStart(range.endContainer, range.endOffset),
  ).slice(0, SELECTOR_CONTEXT_LENGTH);

  return {
    type: 'TextQuoteSelector',
    exact,
    prefix: prefix || undefined,
    suffix: suffix || undefined,
  };
}

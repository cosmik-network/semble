import type { TextQuoteSelector } from '@semble/types';

/**
 * The container's text with whitespace collapsed, as selectors are compared,
 * plus where each character sits in the DOM
 */
export interface TextIndex {
  text: string;
  nodes: Text[];
  /** Per normalized character: index into `nodes` */
  nodeAt: number[];
  /** Per normalized character: offset inside its node */
  offsetAt: number[];
}

export const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

// A selection's text breaks lines between blocks and at <br>, which the
// DOM's own text doesn't, so a space stands in for each
const BLOCK_SELECTOR = [
  'address, article, aside, blockquote, dd, details, div, dl, dt',
  'figcaption, figure, footer, h1, h2, h3, h4, h5, h6, header, hr, li',
  'main, nav, ol, p, pre, section, summary, table, td, th, tr, ul',
].join(', ');

export function buildTextIndex(container: HTMLElement): TextIndex {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );
  const nodes: Text[] = [];
  const nodeAt: number[] = [];
  const offsetAt: number[] = [];
  let text = '';
  // Leading whitespace is dropped, so start as if after a space
  let lastWasSpace = true;
  let lastBlock: Element | null = null;
  let afterBreak = false;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if ((node as Element).tagName === 'BR') afterBreak = true;
      continue;
    }
    const textNode = node as Text;
    const data = textNode.data;
    const nodeIndex = nodes.push(textNode) - 1;
    const block = textNode.parentElement?.closest(BLOCK_SELECTOR) ?? null;
    if ((block !== lastBlock || afterBreak) && !lastWasSpace) {
      text += ' ';
      nodeAt.push(nodeIndex);
      offsetAt.push(0);
      lastWasSpace = true;
    }
    lastBlock = block;
    afterBreak = false;
    for (let i = 0; i < data.length; i++) {
      const isSpace = /\s/.test(data[i]);
      if (isSpace && lastWasSpace) continue;
      text += isSpace ? ' ' : data[i];
      nodeAt.push(nodeIndex);
      offsetAt.push(i);
      lastWasSpace = isSpace;
    }
  }

  return { text, nodes, nodeAt, offsetAt };
}

function commonSuffixLength(a: string, b: string) {
  let n = 0;
  while (
    n < a.length &&
    n < b.length &&
    a[a.length - 1 - n] === b[b.length - 1 - n]
  )
    n++;
  return n;
}

function commonPrefixLength(a: string, b: string) {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

/**
 * Finds a selector's passage in the index. Repeated text is told apart by
 * how much of the prefix and suffix match around each occurrence.
 */
export function anchorTextQuote(
  index: TextIndex,
  selector: TextQuoteSelector,
): { start: number; end: number } | null {
  const exact = normalize(selector.exact);
  if (!exact) return null;

  const prefix = normalize(selector.prefix ?? '');
  const suffix = normalize(selector.suffix ?? '');

  let best: { start: number; score: number } | null = null;
  for (
    let start = index.text.indexOf(exact);
    start !== -1;
    start = index.text.indexOf(exact, start + 1)
  ) {
    // The selection was trimmed, so a boundary space may sit either side
    const before = index.text
      .slice(Math.max(0, start - prefix.length - 1), start)
      .trimEnd();
    const after = index.text
      .slice(start + exact.length, start + exact.length + suffix.length + 1)
      .trimStart();
    const score =
      commonSuffixLength(before, prefix) + commonPrefixLength(after, suffix);
    if (!best || score > best.score) best = { start, score };
  }

  return best && { start: best.start, end: best.start + exact.length };
}

/** A DOM range over normalized offsets [start, end) */
export function toRange(index: TextIndex, start: number, end: number): Range {
  const range = document.createRange();
  range.setStart(index.nodes[index.nodeAt[start]], index.offsetAt[start]);
  range.setEnd(index.nodes[index.nodeAt[end - 1]], index.offsetAt[end - 1] + 1);
  return range;
}

/**
 * The line boxes of [start, end), text only: a range's own client rects
 * would include the boxes of whole elements it spans, such as paragraphs
 */
export function textRects(
  index: TextIndex,
  start: number,
  end: number,
): DOMRect[] {
  const rects: DOMRect[] = [];
  const firstNode = index.nodeAt[start];
  const lastNode = index.nodeAt[end - 1];
  for (let n = firstNode; n <= lastNode; n++) {
    const node = index.nodes[n];
    const range = document.createRange();
    range.setStart(node, n === firstNode ? index.offsetAt[start] : 0);
    range.setEnd(
      node,
      n === lastNode ? index.offsetAt[end - 1] + 1 : node.data.length,
    );
    for (const rect of Array.from(range.getClientRects())) {
      if (rect.width > 0 && rect.height > 0) rects.push(rect);
    }
  }
  return mergeLines(rects);
}

/** Joins the pieces of one line, such as text either side of a link */
function mergeLines(rects: DOMRect[]): DOMRect[] {
  const merged: DOMRect[] = [];
  for (const rect of rects) {
    const last = merged.at(-1);
    const sameLine =
      last &&
      rect.top < last.bottom &&
      rect.bottom > last.top &&
      rect.left <= last.right + 2;
    if (!last || !sameLine) {
      merged.push(rect);
      continue;
    }
    const top = Math.min(last.top, rect.top);
    const left = Math.min(last.left, rect.left);
    merged[merged.length - 1] = new DOMRect(
      left,
      top,
      Math.max(last.right, rect.right) - left,
      Math.max(last.bottom, rect.bottom) - top,
    );
  }
  return merged;
}

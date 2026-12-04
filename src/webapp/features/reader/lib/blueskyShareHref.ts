import { normalizeQuotedText } from '@semble/types';
import { getAnnotationHref, getAppOrigin } from '@/lib/utils/link';

// Bluesky caps a post at 300 graphemes
const MAX_POST_LENGTH = 300;

// Created on first use, falling back to code points where Segmenter is missing
let segmenter: Intl.Segmenter | undefined;
function graphemes(text: string) {
  if (typeof Intl.Segmenter === 'undefined') return Array.from(text);
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/** A compose intent quoting the passage and linking its annotation page */
export function blueskyShareHref(quote: string, cid: string) {
  const link = `${getAppOrigin()}${getAnnotationHref(cid)}`;
  // Graphemes, so emoji are never split; the 4 covers the quotes and gap
  const chars = graphemes(normalizeQuotedText(quote));
  const room = MAX_POST_LENGTH - graphemes(link).length - 4;

  let text = link;
  if (room > 1 && chars.length > 0) {
    const clipped =
      chars.length > room
        ? `${chars.slice(0, room - 1).join('')}…`
        : chars.join('');
    text = `“${clipped}”\n\n${link}`;
  }
  return `https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`;
}

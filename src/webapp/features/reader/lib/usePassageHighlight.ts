import { useEffect } from 'react';

const HIGHLIGHT_NAME = 'reader-annotation';

/** Paints a range through the CSS Custom Highlight API, leaving the DOM untouched */
export function usePassageHighlight(range: Range | null) {
  useEffect(() => {
    if (!range || typeof CSS === 'undefined' || !('highlights' in CSS)) return;
    CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(range));
    return () => {
      CSS.highlights.delete(HIGHLIGHT_NAME);
    };
  }, [range]);
}

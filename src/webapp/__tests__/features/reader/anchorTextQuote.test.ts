import { describe, expect, it } from 'vitest';
import {
  anchorTextQuote,
  buildTextIndex,
  toRange,
} from '@/features/reader/lib/anchorTextQuote';

function container(html: string) {
  const element = document.createElement('div');
  element.innerHTML = html;
  return element;
}

const quote = (exact: string, prefix?: string, suffix?: string) => ({
  type: 'TextQuoteSelector' as const,
  exact,
  prefix,
  suffix,
});

describe('anchorTextQuote', () => {
  it('finds an exact passage across elements', () => {
    const index = buildTextIndex(
      container('<p>Nobody decides to <em>let it</em> rot.</p>'),
    );
    const match = anchorTextQuote(index, quote('to let it rot'));
    expect(match).not.toBeNull();
    expect(toRange(index, match!.start, match!.end).toString()).toBe(
      'to let it rot',
    );
  });

  it('tells repeated text apart by prefix and suffix', () => {
    const index = buildTextIndex(
      container('<p>the cat sat. Then the cat ran.</p>'),
    );
    const match = anchorTextQuote(index, quote('the cat', 'sat. Then', 'ran.'));
    expect(match?.start).toBe(index.text.lastIndexOf('the cat'));
  });

  it('ignores whitespace and newline differences', () => {
    const index = buildTextIndex(
      container('<p>A shared\n   library</p><p>only stays useful</p>'),
    );
    const match = anchorTextQuote(index, quote('library only  stays'));
    expect(match).not.toBeNull();
    expect(index.text.slice(match!.start, match!.end)).toBe(
      'library only stays',
    );
    expect(toRange(index, match!.start, match!.end).toString()).toBe(
      'libraryonly stays',
    );
  });

  it('treats a line break as a space', () => {
    const index = buildTextIndex(
      container('<p>Roses are red,<br>violets are blue</p>'),
    );
    expect(anchorTextQuote(index, quote('red, violets'))).not.toBeNull();
  });

  it('returns null for text not on the page', () => {
    const index = buildTextIndex(container('<p>Something else</p>'));
    expect(anchorTextQuote(index, quote('missing passage'))).toBeNull();
  });
});

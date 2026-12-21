import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePassageHover } from '@/features/reader/lib/usePassageHover';

const at = (...cids: string[]) => ({
  stops: cids.map((cid) => ({ cid })),
  anchor: { cid: cids[0], line: 0, left: 0 },
});

describe('usePassageHover', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = () => renderHook(() => usePassageHover()).result;
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('opens on the most specific passage once the pointer rests', () => {
    const hover = setup();
    act(() => hover.current.point(at('short', 'long')));
    wait(299);
    expect(hover.current.open).toBeNull();
    wait(1);
    expect(hover.current.open).toMatchObject({ index: 0, stage: 'actions' });
  });

  it('keeps its passage when the pointer crosses another on the way in', () => {
    const hover = setup();
    act(() => hover.current.point(at('short', 'long')));
    wait(300);
    act(() => hover.current.point(at('long')));
    wait(100);
    act(() => hover.current.point(null));
    act(() => hover.current.enter());
    wait(1000);
    expect(hover.current.open?.stops).toEqual([
      { cid: 'short' },
      { cid: 'long' },
    ]);
    act(() => hover.current.leave());
    wait(200);
    expect(hover.current.open).toBeNull();
  });

  it('steps around the overlapping passages without moving', () => {
    const hover = setup();
    act(() => hover.current.point(at('short', 'long')));
    wait(300);
    act(() => hover.current.step(-1));
    expect(hover.current.open).toMatchObject({
      index: 1,
      anchor: { cid: 'short' },
    });
    act(() => hover.current.step(1));
    expect(hover.current.open?.index).toBe(0);
  });

  it('stays open while writing a note', () => {
    const hover = setup();
    act(() => hover.current.point(at('a')));
    wait(300);
    act(() => hover.current.enter());
    act(() => hover.current.setStage('note'));
    act(() => hover.current.leave());
    act(() => hover.current.point(at('b')));
    wait(1000);
    expect(hover.current.open?.stops).toEqual([{ cid: 'a' }]);
  });

  it('does not reopen after a dismissal until the pointer comes back', () => {
    const hover = setup();
    act(() => hover.current.point(at('a')));
    wait(300);
    act(() => hover.current.dismiss());
    act(() => hover.current.point(at('a')));
    wait(1000);
    expect(hover.current.open).toBeNull();
    act(() => hover.current.point(null));
    act(() => hover.current.point(at('a')));
    wait(300);
    expect(hover.current.open).not.toBeNull();
  });
});

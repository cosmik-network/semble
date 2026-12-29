/**
 * Node 18 (the prod runtime as of 2026-12) lacks `AbortSignal.any`
 * (added in Node 20) — calling it there throws a TypeError. This manual
 * combination is the portable form: first signal to abort wins, and the
 * winning signal's `reason` is preserved so callers can distinguish an
 * upstream timeout from their own cancellation.
 */
export function combineSignals(a: AbortSignal, b: AbortSignal): AbortSignal {
  if (
    typeof (AbortSignal as unknown as { any?: unknown }).any === 'function'
  ) {
    return AbortSignal.any([a, b]);
  }
  const controller = new AbortController();
  const adopt = (signal: AbortSignal) => {
    if (signal.aborted) {
      controller.abort(signal.reason);
    } else {
      signal.addEventListener(
        'abort',
        () => controller.abort(signal.reason),
        { once: true },
      );
    }
  };
  adopt(a);
  adopt(b);
  return controller.signal;
}

import { combineSignals } from 'src/shared/infrastructure/http/abortSignals';

// Upper bound for unauthenticated appview/PDS calls. These are read-only
// lookups (handle resolution, public profiles); a degraded upstream must
// fail fast instead of holding inbound requests open for minutes.
export const UPSTREAM_FETCH_TIMEOUT_MS = 5_000;

/**
 * fetch wrapper that aborts after `timeoutMs` (default UPSTREAM_FETCH_TIMEOUT_MS)
 * so a degraded upstream (2026-12-28 bsky outage) fails fast instead of wedging
 * the caller. Combines with any caller-provided signal (portably —
 * AbortSignal.any is Node 20+ and prod runs Node 18).
 */
export function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = UPSTREAM_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = init?.signal
    ? combineSignals(init.signal, timeoutSignal)
    : timeoutSignal;
  return fetch(input, { ...init, signal });
}

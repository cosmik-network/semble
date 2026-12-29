import { combineSignals } from './abortSignals';

/**
 * Process-wide default bound on every outbound `fetch`.
 *
 * The 2026-12-28/29 incident class: an unbounded outbound call hangs its
 * request — and enough hung requests wedge the web machine (Fly PC05/PR04).
 * Explicit timeouts exist on the hot paths (timeoutFetch.ts, the metadata
 * services, LivtetMetadataService), but several callers can't be given
 * one by hand: `NodeOAuthClient` (no fetch injection point), the Upstash
 * vector REST client, OpenReviewUrlMetadataService, and any future bare
 * `fetch` someone adds. This backstop is the safety net for all of them:
 * a generous 30s ceiling on any fetch that didn't bring its own tighter
 * signal — nothing legitimate in the API server takes 30s, and WebSockets
 * (firehose/Jetstream) don't go through fetch at all.
 *
 * Self-installs when imported. `index.ts` imports this module FIRST —
 * before instrument.ts and everything else — so the patch is in place
 * before any module body could capture a fetch reference. Idempotent.
 */

const DEFAULT_BACKSTOP_TIMEOUT_MS = 30_000;

export function installGlobalFetchBackstop(
  timeoutMs: number = DEFAULT_BACKSTOP_TIMEOUT_MS,
): void {
  const current = globalThis.fetch;
  if ((current as { __backstop?: boolean }).__backstop) return;

  const originalFetch = current.bind(globalThis);
  const wrapped = ((
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const backstopSignal = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal
      ? combineSignals(init.signal, backstopSignal)
      : backstopSignal;
    return originalFetch(input, { ...init, signal });
  }) as typeof fetch;
  (wrapped as { __backstop?: boolean }).__backstop = true;
  globalThis.fetch = wrapped;
}

// Self-install on import (see module docs).
installGlobalFetchBackstop();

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
 *
 * Coverage caveat: pre-built Request inputs fetched WITHOUT an init
 * (notably @atproto/oauth-client's DPoP-wrapped calls) pass through
 * unbounded — see the comment in the wrapper. Node 22+ fixes the undici
 * merge bug that necessitates the pass-through.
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
    // A pre-built Request with no init must pass through untouched:
    // Node 18's undici reconstructs the request when init is non-empty,
    // silently DROPPING its headers — this broke @atproto/oauth-client's
    // DPoP token requests (PDS 415, content-type lost; reproduced on
    // Node 18.18.2, the fb1b3f2e auth outage of 2026-12-29). These calls
    // are unbounded until the runtime upgrades to Node 22+ where the
    // merge is fixed.
    if (init == null && input instanceof Request) {
      return originalFetch(input);
    }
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

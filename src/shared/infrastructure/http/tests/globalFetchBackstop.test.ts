import { combineSignals } from '../abortSignals';
// Importing the module self-installs the backstop on globalThis.fetch.
import { installGlobalFetchBackstop } from '../globalFetchBackstop';

describe('combineSignals (Node 18-safe AbortSignal.any)', () => {
  it('aborts immediately with the pre-aborted signal, preserving its reason', () => {
    const a = AbortSignal.timeout(5000);
    const b = AbortSignal.abort(new Error('caller cancelled'));
    const combined = combineSignals(a, b);

    expect(combined.aborted).toBe(true);
    expect(combined.reason).toEqual(new Error('caller cancelled'));
  });

  it('stays pending until one of the signals aborts, keeping its reason', () => {
    const controllerA = new AbortController();
    const controllerB = new AbortController();
    const combined = combineSignals(controllerA.signal, controllerB.signal);

    expect(combined.aborted).toBe(false);
    controllerB.abort(new Error('b first'));
    expect(combined.aborted).toBe(true);
    expect(combined.reason).toEqual(new Error('b first'));
  });
});

/**
 * Fake fetch that models the abort semantics of the real one: it settles
 * only when its signal aborts (a plain never-settling promise would ignore
 * signals and prove nothing).
 */
function signalRespectingFetch(): typeof fetch {
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      if (signal?.aborted) throw signal.reason;
      signal?.addEventListener('abort', () => reject(signal.reason), {
        once: true,
      });
      // No signal: hangs forever, like an unbounded upstream.
    })) as typeof fetch;
}

describe('globalFetchBackstop', () => {
  const fetchAtImport = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = fetchAtImport;
  });

  it('is installed at import time and is idempotent', () => {
    expect((globalThis.fetch as { __backstop?: boolean }).__backstop).toBe(
      true,
    );
    const wrapped = globalThis.fetch;

    installGlobalFetchBackstop();
    expect(globalThis.fetch).toBe(wrapped);
  });

  it('honors a tighter caller signal alongside the backstop', async () => {
    globalThis.fetch = signalRespectingFetch();
    installGlobalFetchBackstop();

    const callerSignal = AbortSignal.timeout(50);
    await expect(
      globalThis.fetch('https://example.test/x', { signal: callerSignal }),
    ).rejects.toBeTruthy();
  });

  it('bounds fetches that carry no signal of their own', async () => {
    globalThis.fetch = signalRespectingFetch();
    installGlobalFetchBackstop(50);

    await expect(
      globalThis.fetch('https://example.test/x'),
    ).rejects.toBeTruthy();
  });

  it('passes pre-built Requests without init through untouched', async () => {
    // 2026-12-29 auth outage (fb1b3f2e): fabricating an init for a Request
    // input made Node 18 undici drop the request's headers — the PDS saw
    // no Content-Type on @atproto/oauth-client's DPoP token requests and
    // answered 415. Pre-built Request + no init must reach the original
    // fetch with no init at all.
    const seen: Array<[unknown, unknown]> = [];
    globalThis.fetch = ((input: unknown, init?: unknown) => {
      seen.push([input, init]);
      return Promise.resolve(new Response('{}'));
    }) as typeof fetch;
    installGlobalFetchBackstop();

    const request = new Request('https://example.test/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token',
    });
    await globalThis.fetch(request);

    expect(seen[0]![0]).toBe(request);
    expect(seen[0]![1]).toBeUndefined();
  });
});

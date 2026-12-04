import type { GetProfileResponse } from '@/api-client/ApiClient';
import { cache } from 'react';
import { ClientCookieAuthService } from '@/services/auth/CookieAuthService.client';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import { ApiError, NoSessionError } from '@/api-client/errors';
import posthog from 'posthog-js';
import { shouldCaptureAnalytics } from '@/features/analytics/utils';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://127.0.0.1:4000';

// Concurrent-call dedup: many DAL functions preflight the session check, so a
// page mount fires several at once — share one in-flight request.
let refreshPromise: Promise<GetProfileResponse | null> | null = null;

// Short time-based memo. React's cache() is a no-op in the browser and the
// mutex above only covers concurrent calls; without this, sequential queries
// milliseconds apart each cost a full /api/auth/me round trip (which in turn
// hits the backend's myProfile).
const MEMO_TTL_MS = 10_000;
let memo: {
  at: number;
  value?: GetProfileResponse | null;
  error?: unknown;
} | null = null;

interface VerifySessionOptions {
  redirectOnFail?: boolean;
}

export const verifySessionOnClient = cache(
  async (
    options?: VerifySessionOptions,
  ): Promise<GetProfileResponse | null> => {
    const { redirectOnFail = false } = options || {};

    // Browser-only by construction: it authenticates via `credentials: 'include'`
    // on HttpOnly cookies, which a server render cannot supply. Short-circuit
    // rather than firing an /api/auth/me request that always 401s during SSR.
    // Server Components should use verifySessionOnServer from dal.server.ts.
    if (typeof window === 'undefined') return null;

    if (memo && Date.now() - memo.at < MEMO_TTL_MS) {
      if ('error' in memo && memo.error !== undefined) throw memo.error;
      if (!memo.value && redirectOnFail) {
        window.location.href = getLoginPathWithRedirect();
        return null;
      }
      return memo.value ?? null;
    }

    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      try {
        const response = await fetch(`${appUrl}/api/auth/me`, {
          method: 'GET',
          credentials: 'include',
        });

        if (!response.ok) {
          // The route distinguishes a plain guest (no credentials) from a
          // session that must be re-established (dead ATProto session,
          // failed refresh). The latter surfaces as NoSessionError (a 401
          // ApiError) so the global auth handler logs the user out once,
          // instead of queries retrying a definitive failure.
          let reason: string | undefined;
          try {
            reason = (await response.json())?.reason;
          } catch {
            // Non-JSON error body — treat as transient.
          }

          if (reason === 'reauth_required') {
            const error = new NoSessionError();
            memo = { at: Date.now(), error };
            throw error;
          }

          if (response.status === 401) {
            // A plain guest: no credentials, nothing to repair. Redirect to
            // login only when the caller asked for it.
            memo = { at: Date.now(), value: null };
            if (redirectOnFail) {
              window.location.href = getLoginPathWithRedirect();
            }
            return null;
          }

          // Anything else (400, 5xx, ...) is a transient failure, not proof
          // the session is dead: keep the client's auth state and surface it
          // as an error so the failing action errors without logging the
          // user out. Returning null here would make DAL callers throw
          // NoSessionError, which the global handler treats as a logout.
          const error = new ApiError(
            `Session check failed with status ${response.status}`,
            response.status,
            'SESSION_CHECK_FAILED',
          );
          memo = { at: Date.now(), error };
          throw error;
        }

        const { user }: { user: GetProfileResponse } = await response.json();
        memo = { at: Date.now(), value: user };
        return user;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },
);

/**
 * Drops the memoized session. Must be called on logout: the memo outlives the
 * cookies, so without this the next session check within the TTL replays the
 * logged-in user instead of seeing the cleared credentials.
 */
export const clearSessionMemo = (): void => {
  memo = null;
};

/**
 * The user from a recent session check, without firing a new /api/auth/me
 * round trip. For UI that needs the signed-in user's handle (e.g. the
 * scope-missing reconnect prompt) but shouldn't trigger requests. Null when
 * no recent check succeeded.
 */
export const getCachedSessionUser = (): GetProfileResponse | null =>
  memo?.value ?? null;

// One forced logout fans out to every in-flight query that 401s; count it once.
let forcedLogoutTracked = false;

/**
 * Records an involuntary logout. logoutUser is only reached when the app
 * forces one (user-initiated logout goes through useAuth), so this event's
 * rate is the rate at which users get kicked out.
 */
function trackForcedLogout(cause: unknown): void {
  if (forcedLogoutTracked || !shouldCaptureAnalytics()) return;
  forcedLogoutTracked = true;

  const apiError = cause instanceof ApiError ? cause : undefined;
  posthog.capture(
    'forced_logout',
    {
      // PDS_SESSION_EXPIRED: a PDS write couldn't restore the ATProto session.
      // NO_SESSION: /api/auth/me reported reauth_required (refresh failed or
      // the ATProto session is gone).
      reason: apiError
        ? (apiError.code ?? `HTTP_${apiError.statusCode}`)
        : 'NON_API_ERROR',
      status_code: apiError?.statusCode,
      error_message:
        cause instanceof Error ? cause.message.slice(0, 500) : undefined,
      page_path: window.location.pathname,
    },
    // The redirect below unloads the page before a batched send would flush.
    { transport: 'sendBeacon', send_instantly: true },
  );
}

/**
 * Logs out the current user by clearing tokens and redirecting to login.
 * Only for involuntary logouts; pass the error that forced it so it can be
 * tracked.
 */
export const logoutUser = async (cause?: unknown): Promise<void> => {
  if (typeof window !== 'undefined') trackForcedLogout(cause);
  clearSessionMemo();
  await ClientCookieAuthService.clearTokens();
  if (typeof window !== 'undefined') {
    // Remember where the user was so re-authenticating returns them there
    window.location.href = getLoginPathWithRedirect();
  }
};

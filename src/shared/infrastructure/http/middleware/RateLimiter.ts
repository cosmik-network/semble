import { RequestHandler } from 'express';
import type Redis from 'ioredis';
import * as Sentry from '@sentry/node';

const WINDOW_MS = 60_000;
// Key TTL: window length plus buffer so a window's key outlives its hits
const KEY_TTL_MS = 2 * WINDOW_MS;
// Throttle 429 telemetry to one log per IP per window — an active attack
// must not flood the logs quota with thousands of rejection lines
const THROTTLE_MS = 60_000;

export interface RateLimiterOptions {
  redis: Redis;
  /** Per-IP, per-minute cap for requests with no credentials */
  anonPerMin: number;
  /** Per-IP, per-minute cap for requests presenting credentials */
  credPerMin: number;
}

/**
 * Redis-backed fixed-window rate limiter for the public surfaces
 * (/xrpc, /mcp). One INCR+PEXPIRE pipeline per request, shared across all
 * Fly machines.
 *
 * Tiering happens before auth validation (this middleware runs before route
 * auth): requests with an Authorization or X-API-Key header get the higher
 * credPerMin cap, everything else the anonPerMin cap. A bot can spoof a
 * header to reach the higher tier, but it is still IP-capped there.
 *
 * Fails OPEN: any Redis error logs (throttled) and allows the request — a
 * Redis blip must not turn into an API outage (see the Dec 2026 Upstash
 * quorum incident).
 */
export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const { redis, anonPerMin, credPerMin } = options;

  // ip -> last 429-log timestamp, for telemetry throttling
  const lastLogged = new Map<string, number>();

  function shouldLog429(key: string): boolean {
    const now = Date.now();
    const last = lastLogged.get(key);
    if (last && now - last < THROTTLE_MS) return false;
    if (lastLogged.size > 10_000) lastLogged.clear();
    lastLogged.set(key, now);
    return true;
  }

  return (req, res, next) => {
    // Only the public, unauthenticated surfaces; /api is cookie-authed and
    // CORS-locked and deliberately not limited.
    const path = req.path;
    if (!path.startsWith('/xrpc') && !path.startsWith('/mcp')) {
      next();
      return;
    }

    // Fly terminates TLS; the real client IP arrives in this header.
    const ip =
      (typeof req.headers['fly-client-ip'] === 'string' &&
        req.headers['fly-client-ip']) ||
      req.ip;
    if (!ip) {
      next();
      return;
    }

    // Tier from credential presence (pre-validation; see class docs)
    const hasCredentials =
      typeof req.headers.authorization === 'string' ||
      typeof req.headers['x-api-key'] === 'string';
    const tier = hasCredentials ? 'cred' : 'anon';
    const limit = hasCredentials ? credPerMin : anonPerMin;

    const windowIndex = Math.floor(Date.now() / WINDOW_MS);
    const key = `ratelimit:${tier}:${ip}:${windowIndex}`;

    redis
      .multi()
      .incr(key)
      .pexpire(key, KEY_TTL_MS)
      .exec()
      .then((replies) => {
        const count = (replies?.[0]?.[1] as number | undefined) ?? 0;
        if (count <= limit) {
          next();
          return;
        }

        const retryAfterSec = Math.ceil(
          ((windowIndex + 1) * WINDOW_MS - Date.now()) / 1000,
        );
        if (shouldLog429(`${tier}:${ip}`)) {
          console.log(
            `[rate-limit] 429 ${tier} ip=${ip} ${req.method} ${req.originalUrl} (limit ${limit}/min)`,
          );
          try {
            if (Sentry.isInitialized()) {
              Sentry.logger.warn('rate_limit.rejected', {
                attributes: { ip, tier, limit },
              });
            }
          } catch {
            // telemetry must never affect enforcement
          }
        }

        res
          .status(429)
          .set('Retry-After', String(Math.max(retryAfterSec, 1)))
          .json({
            error: 'TooManyRequests',
            message: 'Rate limit exceeded. Slow down and retry shortly.',
          });
      })
      .catch((error) => {
        // Fail open — log throttled so a Redis outage doesn't spam logs
        if (shouldLog429(`redis-error:${ip}`)) {
          console.error('[rate-limit] redis error, failing open:', error);
        }
        next();
      });
  };
}

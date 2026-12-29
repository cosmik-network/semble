import { RequestHandler, Response } from 'express';
import type Redis from 'ioredis';

/**
 * Exact route names (path after the /api or /xrpc mount prefix) eligible for
 * anonymous response caching. Allowlist, not blanket: these are the hot,
 * caller-independent GETs measured during the 2026-12-28/29 incidents —
 * anything user-scoped, mutating, or auth-varying must never be cached.
 */
const CACHEABLE_ROUTE_NAMES = new Set<string>([
  'network.cosmik.card.getUrlMetadata',
  'network.cosmik.card.getUrlStats',
  'network.cosmik.card.getLibrariesForUrl',
  'network.cosmik.card.getAnnotationsForUrl',
  'network.cosmik.collection.getForUrl',
  'network.cosmik.collection.getByAtUri',
  'network.cosmik.search.getSimilarUrls',
]);

const CACHE_KEY_PREFIX = 'respcache:v1:';
// Never cache payloads above this size — a single huge response must not
// evict-bomb the shared Redis or stall the response path on serialization.
const MAX_CACHEABLE_BODY_BYTES = 256 * 1024;

export interface AnonymousResponseCacheOptions {
  redis: Redis;
  ttlSeconds: number;
}

/**
 * Redis cache-aside for anonymous GETs on the hot public endpoints. The same
 * URLs are re-fetched every minute by SSR renders, integrations (Livtet) and
 * crawlers, each costing the full query fan-out behind these routes
 * (2026-12-29: that repeat volume saturated the app tier at ~500 req/min).
 * A cache hit answers from Redis instead.
 *
 * Anonymous = no cookie, no Authorization, no X-API-Key header (same
 * pre-validation check the rate limiter uses). Any credentialed request
 * bypasses the cache entirely and always hits the route handler, so
 * per-user responses are never served to another caller.
 *
 * Fails OPEN: on any Redis error the request proceeds uncached — a Redis
 * blip must not become an API outage.
 */
export function createAnonymousResponseCache(
  options: AnonymousResponseCacheOptions,
): RequestHandler {
  const { redis, ttlSeconds } = options;

  function cacheKey(routeName: string, query: object): string {
    // Sort query params so callers that order keys differently still share
    // one cache entry for the same logical request.
    const entries = Object.entries(query as Record<string, unknown>).sort(
      ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
    );
    const normalizedQuery = JSON.stringify(entries);
    return `${CACHE_KEY_PREFIX}${routeName}:${normalizedQuery}`;
  }

  function isCacheable(req: Parameters<RequestHandler>[0]): string | null {
    if (req.method !== 'GET') return null;

    // Credential presence (pre-validation): cookies, bearer, or API key all
    // mean the response may be caller-specific — never cache those.
    if (req.headers.cookie) return null;
    if (typeof req.headers.authorization === 'string') return null;
    if (typeof req.headers['x-api-key'] === 'string') return null;

    const mount = req.path.match(/^\/(?:api|xrpc)\/(.+)$/);
    if (!mount) return null;
    const routeName = mount[1]!;
    if (!CACHEABLE_ROUTE_NAMES.has(routeName)) return null;

    return routeName;
  }

  /** Wrap res.json so a successful response is written back to the cache. */
  function captureResponse(res: Response, key: string): void {
    const originalJson = res.json.bind(res);
    let captured = false;
    res.json = (body: unknown) => {
      if (!captured && res.statusCode === 200) {
        captured = true;
        try {
          const serialized = JSON.stringify(body);
          if (serialized && serialized.length <= MAX_CACHEABLE_BODY_BYTES) {
            void redis
              .setex(key, ttlSeconds, serialized)
              .catch(() => {/* cache write failures are non-fatal */});
          }
        } catch {
          // Unserializable body — skip caching, still serve it.
        }
      }
      return originalJson(body as object);
    };
  }

  return (req, res, next) => {
    const routeName = isCacheable(req);
    if (!routeName) {
      next();
      return;
    }
    const key = cacheKey(routeName, req.query);

    redis
      .get(key)
      .then((cached) => {
        if (typeof cached !== 'string') {
          captureResponse(res, key);
          next();
          return;
        }
        res
          .status(200)
          .set('X-Response-Cache', 'hit')
          .set('Content-Type', 'application/json; charset=utf-8')
          .end(cached);
      })
      .catch(() => {
        // Fail open: no cache available, serve fresh.
        next();
      });
  };
}

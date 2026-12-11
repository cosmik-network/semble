import { Router, Request, Response } from 'express';
import { EndOfYearRewindRepository } from '../../end-of-year/EndOfYearRewindRepository';
import { StatsCache } from '../../StatsCache';

// Rewind data shifts as users keep curating through December; an hour is
// stale enough to be cheap and fresh enough that a rewind doesn't show
// numbers a day old. Bump freely after 2026 closes — the data is immutable.
const CACHE_TTL_SECONDS = 3600;

/**
 * 2026 end-of-year rewind — user-facing.
 *
 * GET /api/end-of-year?did=<did> runs all 18 rewind queries concurrently
 * against the stats pool and returns one object keyed by query slug
 * (cardsCreated, topReferredTo, …). No auth: rewinds are shareable, so
 * anyone can fetch anyone's — which is why the whole payload is cached
 * per DID (StatsCache: Redis read-through + in-flight dedup). Each value
 * is the query's rows, or null if that query failed (message under
 * errors.<key>); a single query timing out (typically the heavy
 * full-window ones, 10 and 17) doesn't void the rest of the payload.
 */
export function registerEndOfYearRoutes(
  router: Router,
  endOfYearRewindRepository: EndOfYearRewindRepository,
  statsCache: StatsCache,
): void {
  router.get('/end-of-year', async (req: Request, res: Response) => {
    const did = String(req.query.did ?? '');
    if (!did) {
      return res.status(400).json({ message: 'did query param is required' });
    }

    const result = await statsCache.getOrCompute(
      `end-of-year:v1:${did}`,
      CACHE_TTL_SECONDS,
      () => computeRewind(endOfYearRewindRepository, did),
    );

    return res.status(200).json({ did, ...result });
  });
}

async function computeRewind(
  endOfYearRewindRepository: EndOfYearRewindRepository,
  did: string,
): Promise<{ errors: Record<string, string> } & Record<string, unknown>> {
  const queries: Record<string, () => Promise<unknown>> = {
    cardsCreated: () => endOfYearRewindRepository.getCardsCreated(did),
    collectionsCreated: () =>
      endOfYearRewindRepository.getCollectionsCreated(did),
    connectionsCreated: () =>
      endOfYearRewindRepository.getConnectionsCreated(did),
    collectionsFollowed: () =>
      endOfYearRewindRepository.getCollectionsFollowed(did),
    usersFollowed: () => endOfYearRewindRepository.getUsersFollowed(did),
    followersGained: () => endOfYearRewindRepository.getFollowersGained(did),
    collectionFollowers: () =>
      endOfYearRewindRepository.getCollectionFollowers(did),
    topCollectionsByFollowers: () =>
      endOfYearRewindRepository.getTopCollectionsByFollowers(did),
    topOpenCollectionsByContributions: () =>
      endOfYearRewindRepository.getTopOpenCollectionsByContributions(did),
    firstLinksMostInteractions: () =>
      endOfYearRewindRepository.getTopFirstInteractedLinks(did),
    topReferredTo: () => endOfYearRewindRepository.getTopReferredUsers(did),
    topReferredBy: () => endOfYearRewindRepository.getTopReferrerUsers(did),
    topUrlOverlap: () => endOfYearRewindRepository.getTopUrlOverlapUsers(did),
    topCommonCollectionFollowers: () =>
      endOfYearRewindRepository.getTopCommonCollectionFollowers(did),
    linksOnlyYouSaved: () =>
      endOfYearRewindRepository.getLinksOnlyYouSaved(did),
    openCollectionsContributedTo: () =>
      endOfYearRewindRepository.getContributedCollections(did),
    linksFirstInteracted: () =>
      endOfYearRewindRepository.getLinksFirstInteractedCount(did),
    openCollectionContributionsReceived: () =>
      endOfYearRewindRepository.getOpenCollectionContributionsReceived(did),
  };

  // Run all queries concurrently; each resolves to
  // [key, rows, null] or [key, null, error] so one failure (e.g. a
  // statement_timeout on the heavy queries) doesn't void the payload.
  const entries = await Promise.all(
    Object.entries(queries).map(async ([key, run]) => {
      try {
        return [key, await run(), null] as const;
      } catch (error) {
        return [key, null, error] as const;
      }
    }),
  );

  const payload: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  for (const [key, rows, error] of entries) {
    if (error === null) {
      payload[key] = rows;
    } else {
      payload[key] = null;
      errors[key] = error instanceof Error ? error.message : String(error);
    }
  }

  return { errors, ...payload };
}

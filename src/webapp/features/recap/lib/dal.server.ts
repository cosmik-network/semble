import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getProfile } from '@/features/profile/lib/dal';
import { getApiBaseUrl } from '@/lib/apiBase';
import { createSembleClient } from '@/services/client.apiClient';
import type { GetCollectionPageResponse } from '@semble/types';
import type { RecapResponse } from '../types';
import { UnavailableError } from './hydrateTop';

/**
 * Server-only fetch of the 2026 recap. The endpoint is public and
 * Redis-cached per DID on the API server, so no auth or extra caching here.
 */
export const getRecap = cache(async (did: string): Promise<RecapResponse> => {
  const res = await fetch(
    `${getApiBaseUrl()}/api/end-of-year?did=${encodeURIComponent(did)}`,
  );
  if (!res.ok) {
    throw new Error(`Failed to load 2026 recap (${res.status})`);
  }
  return res.json();
});

// Recap lists hydrate dozens of rows per view. Server fetches carry no
// session, so the responses are the same for everyone and safe to share
// across requests. Errors aren't cached.
const HYDRATION_CACHE = { revalidate: 60 * 60 };

export const getRecapProfile = cache(
  unstable_cache(
    (did: string) => getProfile(did),
    ['recap-profile'],
    HYDRATION_CACHE,
  ),
);

/**
 * Hydrate a recap collection id into a full Collection for CollectionCard.
 * limit 1 keeps the payload minimal — only the collection fields are used.
 * Unauthenticated on purpose — the network recap is a public page, and the
 * underlying endpoints use optionalAuth anyway.
 */
export const getRecapCollection = cache(
  unstable_cache(
    (collectionId: string) =>
      createSembleClient().getCollectionPage(collectionId, {
        page: 1,
        limit: 1,
      }),
    ['recap-collection'],
    HYDRATION_CACHE,
  ),
);

/**
 * Same as getRecapCollection, but resolves the collection by its web URL
 * ingredients (author handle + record key) — used for offline-exported
 * recap rows that only carry a semble.so collection URL.
 */
export const getRecapCollectionByAtUri = cache(
  unstable_cache(
    (handle: string, recordKey: string) =>
      createSembleClient().getCollectionPageByAtUri({
        handle,
        recordKey,
        page: 1,
        limit: 1,
      }),
    ['recap-collection-by-at-uri'],
    HYDRATION_CACHE,
  ),
);

/** For hydrateTop: without a uri there's no page to link its card to. */
export function requirePublished(collection: GetCollectionPageResponse) {
  if (!collection.uri)
    throw new UnavailableError('Collection is not published');
  return collection;
}

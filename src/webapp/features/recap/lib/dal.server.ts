import { cache } from 'react';
import { getApiBaseUrl } from '@/lib/apiBase';
import { createServerSembleClient } from '@/services/server.apiClient';
import type { RecapResponse } from '../types';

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

/**
 * Hydrate a recap collection id into a full Collection for CollectionCard.
 * limit 1 keeps the payload minimal — only the collection fields are used.
 */
export const getRecapCollection = cache(async (collectionId: string) => {
  const client = await createServerSembleClient();
  return client.getCollectionPage(collectionId, { page: 1, limit: 1 });
});

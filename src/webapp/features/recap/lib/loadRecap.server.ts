import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from '@/api-client/errors';
import { getProfile } from '@/features/profile/lib/dal';
import { buildRecap, type RecapRef } from './buildRecap';
import { getRecap, getRecapCollection } from './dal.server';
import { hydrateTop, UnavailableError } from './hydrateTop';
import { getProfileOrSkip } from './profile';
import { networkTotals } from './networkRecapData';
import type { RecapCollection, RecapPerson, RecapView } from './recapView';

const TOP = 5;

async function people(refs: RecapRef[]): Promise<RecapPerson[]> {
  const rows = await hydrateTop(refs, (ref) => getProfileOrSkip(ref.id), TOP);
  return rows.map(({ row, item }) => ({ profile: item, count: row.count }));
}

async function collections(refs: RecapRef[]): Promise<RecapCollection[]> {
  const resolve = async (ref: RecapRef) => {
    const collection = await getRecapCollection(ref.id);
    // Without one there's no page to link its card to
    if (!collection.uri)
      throw new UnavailableError('Collection is not published');
    return collection;
  };
  const rows = await hydrateTop(refs, resolve, TOP);
  return rows.map(({ row, item }) => ({ collection: item, count: row.count }));
}

/** The recap with people and collections still as ids, for the OG image. */
export const loadRecapSummary = cache(async (handle: string) => {
  const profile = await getProfile(handle);
  return { profile, recap: buildRecap(await getRecap(profile.id)) };
});

export const loadRecap = cache(async (handle: string): Promise<RecapView> => {
  const { profile, recap } = await loadRecapSummary(handle);

  const [
    topCollections,
    contributedCollections,
    referredTo,
    referredBy,
    overlap,
  ] = await Promise.all([
    collections(recap.topCollections),
    collections(recap.contributedCollections),
    people(recap.referredTo),
    people(recap.referredBy),
    people(recap.overlap),
  ]);

  return {
    ...recap,
    profile,
    firstLinks: recap.firstLinks.slice(0, TOP),
    topCollections,
    contributedCollections,
    referredTo,
    referredBy,
    overlap,
    network: {
      cardsSaved: networkTotals.cardsSaved,
      usersFirstLinked: networkTotals.usersFirstLinked,
    },
  };
});

/** For pages: takes the raw route param and ends in not-found when it's nobody. */
export async function loadRecapPage(handleParam: string): Promise<RecapView> {
  try {
    // Page params stay encoded, which matters for the colons in a DID
    return await loadRecap(decodeURIComponent(handleParam));
  } catch (error) {
    // 400 is a malformed handle, 404 an unknown one
    if (
      error instanceof ApiError &&
      (error.statusCode === 400 || error.statusCode === 404)
    ) {
      notFound();
    }
    throw error;
  }
}

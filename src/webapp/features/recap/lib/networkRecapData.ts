import type { NetworkRecap, NetworkTotals } from '../types';
import * as prodData from '../data';
import * as devData from '../dev-data';

/**
 * Network-wide 2026 recap, baked in at build time from offline query
 * results. There is no API call — swap the JSON files to refresh.
 *
 * Source is picked by NEXT_PUBLIC_API_BASE_URL: only an exact
 * 'https://api.semble.so' uses the prod export; anything else (dev
 * default, unset, tunnels) uses the dev export. Both sets are bundled —
 * the JSON is small and the check must happen at runtime.
 */

// Team/internal accounts, kept out of the public leaderboard.
const EXCLUDED_DIDS = new Set([
  'did:plc:6z5botgrc5vekq7j26xnvawq',
  'did:plc:rtf3bjc3w2yn4syxtm4r7jt2',
  'did:plc:3sapfnszmvjc6wa4ml3ybkwb',
  'did:plc:b2p6rujcgpenbtcjposmjuc3',
  'did:plc:k7wclckeajmuibxbamtbejjg',
]);

const raw =
  process.env.NEXT_PUBLIC_API_BASE_URL === 'https://api.semble.so'
    ? prodData
    : devData;

// Keep only rows that don't reference an excluded DID under any of the
// did-shaped keys the queries use. No top-N trimming here — the list
// components trim after hydration so unresolvable entries backfill.
function excludingDids<T extends Record<string, unknown>>(
  rows: T[],
  didKeys: string[],
): T[] {
  return rows.filter((row) =>
    didKeys.every((key) => !EXCLUDED_DIDS.has(row[key] as string)),
  );
}

export const networkRecap: NetworkRecap = {
  topUsersByCards: excludingDids(raw.topUsersByCards, ['did']),
  topUsersByConnections: excludingDids(raw.topUsersByConnections, ['did']),
  topCollectionsByFollowers: excludingDids(raw.topCollectionsByFollowers, [
    'owner_did',
  ]),
  topCollectionsBySavesConnections: raw.topCollectionsBySavesConnections,
  topInfluencers: excludingDids(raw.topInfluencers, ['influencer_did']),
  topCollaborators: excludingDids(raw.topCollaborators, ['collaborator_did']),
  topCommunityOrganizers: excludingDids(raw.topCommunityOrganizers, [
    'organizer_did',
  ]),
  topTrendSetters: excludingDids(raw.topTrendSetters, ['did']),
  topDiscourseMasters: excludingDids(raw.topDiscourseMasters, ['did']),
  topMetaOrganizers: excludingDids(raw.topMetaOrganizers, ['did']),
  topScholarlyCurators: excludingDids(raw.topScholarlyCurators, ['did']),
  topInterminglers: excludingDids(raw.topInterminglers, ['did']),
};

/** The day the export was taken: the month it falls in is only partly counted */
export const networkDataThrough = '2026-12-14';

// Totals are aggregate counts with no dev-specific export, so both
// environments use the prod numbers.
export const networkTotals: NetworkTotals = {
  cardsSaved: prodData.totalCardsSaved[0].cards_saved,
  distinctSavers: prodData.totalCardsSaved[0].distinct_savers,
  collectionsCreated: prodData.totalCollectionsCreated[0].collections_created,
  distinctCreators: prodData.totalCollectionsCreated[0].distinct_creators,
  openCollections: prodData.totalCollectionsCreated[0].open_collections,
  connectionsCreated: prodData.totalConnectionsCreated[0].connections_created,
  distinctConnectionCurators:
    prodData.totalConnectionsCreated[0].distinct_curators,
  peopleFollows: prodData.totalPeopleFollowed[0].people_follows,
  collectionFollows: prodData.totalCollectionsFollowed[0].collection_follows,
  usersFirstLinked: prodData.totalUsersFirstLinked[0].users_first_linked,
  monthlyRollup: prodData.monthlyRollup,
  urlCardsByUrlType: prodData.urlCardsByUrlType,
};

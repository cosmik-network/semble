import { networkRecap } from './networkRecapData';

/**
 * Where a DID sits in the network-wide top-20 exports. The JSON files are
 * capped at 20 rows, so membership in a list is itself the top-20 signal
 * and the row index is the rank. Excluded (team) DIDs never appear.
 */

export interface NetworkRank {
  label: string;
  /** 1-based rank within the network top-20 export. */
  rank: number;
}

const RANKED_LISTS = [
  {
    label: 'most cards saved',
    rows: networkRecap.topUsersByCards,
    didKey: 'did',
  },
  {
    label: 'most connections created',
    rows: networkRecap.topUsersByConnections,
    didKey: 'did',
  },
  {
    label: 'most-followed collections',
    rows: networkRecap.topCollectionsByFollowers,
    didKey: 'owner_did',
  },
  {
    label: 'top recommenders',
    rows: networkRecap.topInfluencers,
    didKey: 'influencer_did',
  },
  {
    label: 'top open collection contributors',
    rows: networkRecap.topCollaborators,
    didKey: 'collaborator_did',
  },
  {
    label: 'top open collection stewards',
    rows: networkRecap.topCommunityOrganizers,
    didKey: 'organizer_did',
  },
  {
    label: 'top trend setters',
    rows: networkRecap.topTrendSetters,
    didKey: 'did',
  },
  {
    label: 'top discourse masters',
    rows: networkRecap.topDiscourseMasters,
    didKey: 'did',
  },
  {
    label: 'top meta-organizers',
    rows: networkRecap.topMetaOrganizers,
    didKey: 'did',
  },
  {
    label: 'top scholarly curators',
    rows: networkRecap.topScholarlyCurators,
    didKey: 'did',
  },
  {
    label: 'top context weavers',
    rows: networkRecap.topInterminglers,
    didKey: 'did',
  },
] as const;

/** All network top-20 ranks held by a DID, best rank first. */
export function getNetworkRanks(did: string): NetworkRank[] {
  const ranks: NetworkRank[] = [];
  for (const { label, rows, didKey } of RANKED_LISTS) {
    const index = rows.findIndex(
      (row) => (row as Record<string, unknown>)[didKey] === did,
    );
    if (index !== -1) ranks.push({ label, rank: index + 1 });
  }
  return ranks.sort((a, b) => a.rank - b.rank);
}

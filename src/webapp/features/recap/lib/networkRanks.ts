import type { RecapTotals } from './buildRecap';
import { networkRecap } from './networkRecapData';

/**
 * Where a DID sits in the network-wide top-20 exports. The JSON files are
 * capped at 20 rows, so membership in a list is itself the top-20 signal
 * and the row index is the rank. Excluded (team) DIDs never appear.
 */

const RANKED_LISTS = [
  {
    label: 'most cards saved',
    stat: 'Cards saved',
    activity: 'saving cards',
    rows: networkRecap.topUsersByCards,
    didKey: 'did',
    countKey: 'cards_created',
    unit: ['card', 'cards'],
    total: 'cardsSaved',
  },
  {
    label: 'most connections created',
    stat: 'Connections made',
    activity: 'making connections',
    rows: networkRecap.topUsersByConnections,
    didKey: 'did',
    countKey: 'connections_created',
    unit: ['connection', 'connections'],
    total: 'connectionsCreated',
  },
  {
    label: 'most-followed collections',
    stat: 'Collection followers',
    activity: 'collection followers',
    rows: networkRecap.topCollectionsByFollowers,
    didKey: 'owner_did',
    countKey: 'follower_count',
    unit: ['follower', 'followers'],
  },
  {
    label: 'top recommenders',
    stat: 'Saves inspired',
    activity: 'leading others to links',
    rows: networkRecap.topInfluencers,
    didKey: 'influencer_did',
    countKey: 'referrals',
    unit: ['save', 'saves'],
  },
  {
    label: 'top open collection contributors',
    stat: 'Cards contributed',
    activity: 'adding to open collections',
    rows: networkRecap.topCollaborators,
    didKey: 'collaborator_did',
    countKey: 'contributions',
    unit: ['card', 'cards'],
    total: 'contributionsMade',
  },
  {
    label: 'top open collection stewards',
    stat: 'Cards from others',
    activity: 'getting others to contribute',
    rows: networkRecap.topCommunityOrganizers,
    didKey: 'organizer_did',
    countKey: 'contributions_received',
    unit: ['card', 'cards'],
    total: 'contributionsReceived',
  },
  {
    label: 'top trend setters',
    stat: 'Links found first',
    activity: 'finding links first',
    rows: networkRecap.topTrendSetters,
    didKey: 'did',
    countKey: 'trendsetter_links',
    unit: ['link', 'links'],
    total: 'linksFoundFirst',
  },
  {
    label: 'top discourse masters',
    stat: 'Supports and opposes',
    activity: 'supporting and opposing ideas',
    rows: networkRecap.topDiscourseMasters,
    didKey: 'did',
    countKey: 'total',
    unit: ['time', 'times'],
  },
  {
    label: 'top meta-organizers',
    stat: 'Collections saved',
    activity: 'saving whole collections',
    rows: networkRecap.topMetaOrganizers,
    didKey: 'did',
    countKey: 'collection_refs',
    unit: ['time', 'times'],
  },
  {
    label: 'top scholarly curators',
    stat: 'Research cards',
    activity: 'saving research',
    rows: networkRecap.topScholarlyCurators,
    didKey: 'did',
    countKey: 'research_cards',
    unit: ['card', 'cards'],
  },
  {
    label: 'top context weavers',
    stat: 'Context per link',
    activity: 'putting links in context',
    rows: networkRecap.topInterminglers,
    didKey: 'did',
    countKey: 'avg_associations_per_url',
    unit: [
      'collection or connection per link',
      'collections and connections per link',
    ],
  },
] as const;

export interface NetworkRank {
  label: (typeof RANKED_LISTS)[number]['label'];
  /** Finishes "You were #2 on Semble for …" */
  activity: string;
  /** Names the count in a list, where it has no unit. */
  stat: string;
  /** 1-based rank within the network top-20 export. */
  rank: number;
  /** What earned the rank. */
  count: number;
  /** The count's unit, for one and for many. */
  unit: readonly [string, string];
}

/** All network top-20 ranks held by a DID, best rank first. */
export function getNetworkRanks(
  did: string,
  totals: RecapTotals,
): NetworkRank[] {
  const ranks: NetworkRank[] = [];
  for (const list of RANKED_LISTS) {
    const rows: readonly Record<string, unknown>[] = list.rows;
    const index = rows.findIndex((row) => row[list.didKey] === did);
    if (index === -1) continue;

    // The export is older than the totals, which other slides show
    const total = 'total' in list ? totals[list.total] : null;
    ranks.push({
      label: list.label,
      activity: list.activity,
      stat: list.stat,
      rank: index + 1,
      count: total ?? Number(rows[index][list.countKey]),
      unit: list.unit,
    });
  }
  return ranks.sort((a, b) => a.rank - b.rank);
}

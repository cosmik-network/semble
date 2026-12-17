import type { RecapResponse } from '../types';
import { classifyArchetype, type Archetype } from './archetypes';
import { getNetworkRanks, type NetworkRank } from './networkRanks';

/** A total is null when its query failed, which is not the same as 0. */
export interface RecapTotals {
  cardsSaved: number | null;
  collectionsCreated: number | null;
  connectionsCreated: number | null;
  collectionsFollowed: number | null;
  peopleFollowed: number | null;
  followersGained: number | null;
  collectionFollowers: number | null;
  linksOnlyYouSaved: number | null;
  linksFoundFirst: number | null;
  contributionsReceived: number | null;
  contributionsMade: number | null;
}

export interface RecapLink {
  url: string;
  count: number;
}

/** A person or collection by id, before it is resolved. */
export interface RecapRef {
  id: string;
  count: number;
}

export interface Recap {
  totals: RecapTotals;
  /** Null when there is too little to go on. */
  archetype: Archetype | null;
  ranks: NetworkRank[];
  firstLinks: RecapLink[];
  topCollections: RecapRef[];
  contributedCollections: RecapRef[];
  referredTo: RecapRef[];
  referredBy: RecapRef[];
  overlap: RecapRef[];
  /** Some queries failed, so parts are missing. */
  incomplete: boolean;
}

// Archivist is the classifier's fallback, so an empty account lands on it too
const MIN_ARCHIVIST_SAVES = 20;

function total(rows: Record<string, string | number>[] | null): number | null {
  if (!rows) return null;
  return Number(Object.values(rows[0] ?? {})[0] ?? 0);
}

function pickArchetype(recap: RecapResponse): Archetype | null {
  const inputs = [
    recap.cardsCreated,
    recap.connectionsCreated,
    recap.collectionsCreated,
    recap.linksFirstInteracted,
    recap.openCollectionContributionsReceived,
    recap.openCollectionsContributedTo,
    recap.topOpenCollectionsByContributions,
  ];
  // A missing input reads as 0 and would pick the wrong archetype
  if (inputs.some((rows) => !rows)) return null;

  const archetype = classifyArchetype(recap);
  const saves = total(recap.cardsCreated) ?? 0;
  if (archetype === 'ARCHIVIST' && saves < MIN_ARCHIVIST_SAVES) return null;
  return archetype;
}

export function buildRecap(recap: RecapResponse): Recap {
  const totals: RecapTotals = {
    cardsSaved: total(recap.cardsCreated),
    collectionsCreated: total(recap.collectionsCreated),
    connectionsCreated: total(recap.connectionsCreated),
    collectionsFollowed: total(recap.collectionsFollowed),
    peopleFollowed: total(recap.usersFollowed),
    followersGained: total(recap.followersGained),
    collectionFollowers: total(recap.collectionFollowers),
    linksOnlyYouSaved: total(recap.linksOnlyYouSaved),
    linksFoundFirst: total(recap.linksFirstInteracted),
    contributionsReceived: total(recap.openCollectionContributionsReceived),
    contributionsMade:
      recap.openCollectionsContributedTo?.reduce(
        (sum, row) => sum + Number(row.contribution_count),
        0,
      ) ?? null,
  };

  return {
    totals,
    archetype: pickArchetype(recap),
    ranks: getNetworkRanks(recap.did, totals),
    firstLinks: (recap.firstLinksMostInteractions ?? []).map((row) => ({
      url: row.url,
      count: Number(row.interaction_count),
    })),
    // The query also returns collections nobody follows
    topCollections: (recap.topCollectionsByFollowers ?? [])
      .map((row) => ({
        id: row.collection_id,
        count: Number(row.follower_count),
      }))
      .filter((ref) => ref.count > 0),
    contributedCollections: (recap.openCollectionsContributedTo ?? []).map(
      (row) => ({
        id: row.collection_id,
        count: Number(row.contribution_count),
      }),
    ),
    referredTo: (recap.topReferredTo ?? []).map((row) => ({
      id: row.referred_did,
      count: Number(row.cards_via_you),
    })),
    referredBy: (recap.topReferredBy ?? []).map((row) => ({
      id: row.referrer_did,
      count: Number(row.cards_referred),
    })),
    overlap: (recap.topUrlOverlap ?? []).map((row) => ({
      id: row.other_did,
      count: Number(row.shared_urls),
    })),
    incomplete: Object.keys(recap.errors).length > 0,
  };
}

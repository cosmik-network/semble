/**
 * Shape of GET /api/end-of-year?did=<did>.
 *
 * Every key mirrors a query slug from the backend route; each value is that
 * query's raw rows (snake_case) or null when the query failed (message under
 * `errors`). COUNT(*) comes back as a string (postgres bigint), so count
 * columns are typed `string | number`.
 */
export interface RecapResponse {
  did: string;
  errors: Record<string, string>;

  // scalar counts — one row, one column
  cardsCreated: { cards_created: string | number }[] | null;
  collectionsCreated: { collections_created: string | number }[] | null;
  connectionsCreated: { connections_created: string | number }[] | null;
  collectionsFollowed: { collections_followed: string | number }[] | null;
  usersFollowed: { users_followed: string | number }[] | null;
  followersGained: { followers_gained: string | number }[] | null;
  collectionFollowers: { collection_followers: string | number }[] | null;
  linksOnlyYouSaved: { links_only_you_saved: string | number }[] | null;
  linksFirstInteracted: { links_first_interacted: string | number }[] | null;
  openCollectionContributionsReceived:
    | {
        open_collection_contributions_received: string | number;
      }[]
    | null;

  // ranked lists
  topCollectionsByFollowers:
    | {
        collection_id: string;
        name: string;
        follower_count: string | number;
      }[]
    | null;
  topOpenCollectionsByContributions:
    | {
        collection_id: string;
        name: string;
        contribution_count: string | number;
      }[]
    | null;
  firstLinksMostInteractions:
    | {
        url: string;
        interaction_count: string | number;
      }[]
    | null;
  topReferredTo:
    | {
        referred_did: string;
        cards_via_you: string | number;
      }[]
    | null;
  topReferredBy:
    | {
        referrer_did: string;
        cards_referred: string | number;
      }[]
    | null;
  topUrlOverlap:
    | {
        other_did: string;
        shared_urls: string | number;
      }[]
    | null;
  topCommonCollectionFollowers:
    | {
        other_did: string;
        common_collections: string | number;
      }[]
    | null;
  openCollectionsContributedTo:
    | {
        collection_id: string;
        name: string;
        owner_did: string;
        contribution_count: string | number;
      }[]
    | null;
}

/**
 * Shape of the network-wide 2026 recap, compiled offline from DB queries
 * into static JSON files under `../data` (no API endpoint involved).
 * Counts are numbers here because the JSON was exported, not streamed
 * from postgres bigint strings.
 */
export interface NetworkRecap {
  topUsersByCards: { did: string; cards_created: number }[];
  topUsersByConnections: { did: string; connections_created: number }[];
  topCollectionsByFollowers: {
    collection_id: string;
    name: string;
    owner_did: string;
    follower_count: number;
  }[];
  topCollectionsBySavesConnections: {
    collection_url: string;
    card_count: number;
    conn_count: number;
    total_saves: number;
  }[];
  topInfluencers: { influencer_did: string; referrals: number }[];
  topCollaborators: { collaborator_did: string; contributions: number }[];
  topCommunityOrganizers: {
    organizer_did: string;
    contributions_received: number;
  }[];
  topTrendSetters: { did: string; trendsetter_links: number }[];
  topDiscourseMasters: {
    did: string;
    supports: number;
    opposes: number;
    total: number;
  }[];
  topMetaOrganizers: { did: string; collection_refs: number }[];
  topScholarlyCurators: { did: string; research_cards: number }[];
  topInterminglers: {
    did: string;
    associations: number;
    distinct_urls: number;
    avg_associations_per_url: number;
  }[];
}

/** One row of the monthly rollup; `month` is a 'YYYY-MM' string. */
export interface MonthlyRollupRow {
  month: string;
  cards_saved: number;
  collections_created: number;
  connections_created: number;
  follows_total: number;
  people_followed: number;
  collections_followed: number;
  users_first_linked: number;
}

/** One row of the URL-type breakdown of URL cards saved. */
export interface UrlCardsByUrlTypeRow {
  url_type: string;
  url_cards: number;
  distinct_savers: number;
}

/**
 * Network-wide 2026 totals, flattened from the single-row totals JSON
 * exports into scalar fields.
 */
export interface NetworkTotals {
  cardsSaved: number;
  distinctSavers: number;
  collectionsCreated: number;
  distinctCreators: number;
  openCollections: number;
  connectionsCreated: number;
  distinctConnectionCurators: number;
  peopleFollows: number;
  collectionFollows: number;
  usersFirstLinked: number;
  monthlyRollup: MonthlyRollupRow[];
  urlCardsByUrlType: UrlCardsByUrlTypeRow[];
}

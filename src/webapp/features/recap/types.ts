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

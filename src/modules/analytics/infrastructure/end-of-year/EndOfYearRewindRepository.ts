import { sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

// Raw row shapes returned by the queries below. Kept loose (snake_case keys,
// Postgres-native types) since these are read-only rewind queries consumed
// directly by route handlers — no domain mapping layer.
export type EndOfYearRow = Record<string, any>;

/**
 * 2026 Rewind — per-DID yearly stats.
 *
 * Every method takes a DID and scopes activity to the 2026 window
 * (created_at >= '2026-01-01' AND created_at < '2027-01-01').
 *
 * Conventions (see the query spec for details):
 * - URL matching across users is always on cards.url, never card_id.
 * - "Contributions" = collection_cards rows added by someone other than the
 *   collection author, scoped to collection_cards.added_at.
 * - follows.target_type: 'USER' for people, 'COLLECTION' for collections.
 */
export class EndOfYearRewindRepository {
  constructor(private db: PostgresJsDatabase) {}

  /** 1. Cards you created in 2026 */
  async getCardsCreated(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS cards_created
      FROM cards
      WHERE author_id = ${did}
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 2. Collections you created in 2026 */
  async getCollectionsCreated(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS collections_created
      FROM collections
      WHERE author_id = ${did}
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 3. Connections you created in 2026 */
  async getConnectionsCreated(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS connections_created
      FROM connections
      WHERE curator_id = ${did}
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 4. Collections you followed in 2026 */
  async getCollectionsFollowed(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS collections_followed
      FROM follows
      WHERE follower_id = ${did}
        AND target_type = 'COLLECTION'
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 5. People you followed in 2026 */
  async getUsersFollowed(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS users_followed
      FROM follows
      WHERE follower_id = ${did}
        AND target_type = 'USER'
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 6. People who followed you in 2026 */
  async getFollowersGained(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS followers_gained
      FROM follows
      WHERE target_id = ${did}
        AND target_type = 'USER'
        AND created_at >= '2026-01-01'
        AND created_at < '2027-01-01'
    `);
  }

  /** 7. People who followed your collections in 2026 */
  async getCollectionFollowers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS collection_followers
      FROM follows f
      JOIN collections c ON c.id::text = f.target_id
      WHERE f.target_type = 'COLLECTION'
        AND c.author_id = ${did}
        AND f.created_at >= '2026-01-01'
        AND f.created_at < '2027-01-01'
    `);
  }

  /** 8. Your collections ranked by 2026 follower count (top 20) */
  async getTopCollectionsByFollowers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT c.id::text AS collection_id, c.name, COUNT(f.follower_id) AS follower_count
      FROM collections c
      LEFT JOIN follows f
        ON f.target_id = c.id::text
       AND f.target_type = 'COLLECTION'
       AND f.created_at >= '2026-01-01'
       AND f.created_at < '2027-01-01'
      WHERE c.author_id = ${did}
      GROUP BY c.id, c.name
      ORDER BY follower_count DESC, c.created_at ASC
      LIMIT 20
    `);
  }

  /** 9. Top 20 open collections by contributions from others in 2026 */
  async getTopOpenCollectionsByContributions(
    did: string,
  ): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT c.id::text AS collection_id, c.name, COUNT(cc.id) AS contribution_count
      FROM collections c
      JOIN collection_cards cc
        ON cc.collection_id = c.id
       AND cc.added_by <> ${did}
       AND cc.added_at >= '2026-01-01'
       AND cc.added_at < '2027-01-01'
      WHERE c.author_id = ${did}
        AND c.access_type = 'OPEN'
      GROUP BY c.id, c.name
      ORDER BY contribution_count DESC
      LIMIT 20
    `);
  }

  /**
   * 10. Links you interacted with first that got the most interactions in
   * 2026 (top 20). Interactions unify card saves and URL-side connections,
   * matched by URL.
   */
  async getTopFirstInteractedLinks(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      WITH my_urls AS (
        SELECT url, MIN(created_at) AS my_first_save
        FROM cards
        WHERE author_id = ${did}
          AND url IS NOT NULL
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
        GROUP BY url
      ),
      all_saves AS (
        SELECT url, author_id AS did, created_at
        FROM cards
        WHERE url IS NOT NULL
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      ),
      all_connects AS (
        SELECT source_value AS url, curator_id AS did, created_at
        FROM connections
        WHERE source_type = 'URL'
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
        UNION ALL
        SELECT target_value, curator_id, created_at
        FROM connections
        WHERE target_type = 'URL'
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      ),
      interactions AS (
        SELECT url, did, MIN(created_at) AS first_at
        FROM (
          SELECT * FROM all_saves
          UNION ALL
          SELECT * FROM all_connects
        ) i
        GROUP BY url, did
      )
      SELECT m.url,
             COUNT(i.did) AS interaction_count
      FROM my_urls m
      JOIN interactions i
        ON i.url = m.url
       AND i.did <> ${did}
      GROUP BY m.url, m.my_first_save
      HAVING m.my_first_save <= MIN(i.first_at)
      ORDER BY interaction_count DESC, m.my_first_save ASC
      LIMIT 20
    `);
  }

  /** 11. Top 20 users you referred content to in 2026 (via your cards) */
  async getTopReferredUsers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT c.author_id AS referred_did, COUNT(*) AS cards_via_you
      FROM cards c
      JOIN cards via ON via.id = c.via_card_id
      WHERE c.created_at >= '2026-01-01'
        AND c.created_at < '2027-01-01'
        AND c.author_id <> ${did}
        AND via.author_id = ${did}
        AND via.created_at >= '2026-01-01'
        AND via.created_at < '2027-01-01'
      GROUP BY c.author_id
      ORDER BY cards_via_you DESC
      LIMIT 20
    `);
  }

  /** 12. Top 20 users who referred you to content in 2026 */
  async getTopReferrerUsers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT via.author_id AS referrer_did, COUNT(*) AS cards_referred
      FROM cards c
      JOIN cards via ON via.id = c.via_card_id
      WHERE c.author_id = ${did}
        AND c.created_at >= '2026-01-01'
        AND c.created_at < '2027-01-01'
        AND via.author_id <> ${did}
      GROUP BY via.author_id
      ORDER BY cards_referred DESC
      LIMIT 20
    `);
  }

  /** 13. Top 20 users you have the most URL overlap with in 2026 */
  async getTopUrlOverlapUsers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      WITH my_urls AS (
        SELECT DISTINCT url
        FROM cards
        WHERE author_id = ${did}
          AND url IS NOT NULL
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      )
      SELECT c.author_id AS other_did, COUNT(DISTINCT c.url) AS shared_urls
      FROM cards c
      JOIN my_urls m ON m.url = c.url
      WHERE c.author_id <> ${did}
        AND c.created_at >= '2026-01-01'
        AND c.created_at < '2027-01-01'
      GROUP BY c.author_id
      ORDER BY shared_urls DESC
      LIMIT 20
    `);
  }

  /** 14. Top 20 users who follow the most collections in common with you */
  async getTopCommonCollectionFollowers(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      WITH my_followed AS (
        SELECT target_id
        FROM follows
        WHERE follower_id = ${did}
          AND target_type = 'COLLECTION'
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      )
      SELECT f.follower_id AS other_did, COUNT(DISTINCT f.target_id) AS common_collections
      FROM follows f
      JOIN my_followed m ON m.target_id = f.target_id
      WHERE f.follower_id <> ${did}
        AND f.target_type = 'COLLECTION'
        AND f.created_at >= '2026-01-01'
        AND f.created_at < '2027-01-01'
      GROUP BY f.follower_id
      ORDER BY common_collections DESC
      LIMIT 20
    `);
  }

  /** 15. Links you saved that no one else did in 2026 */
  async getLinksOnlyYouSaved(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      WITH my_urls AS (
        SELECT DISTINCT url
        FROM cards
        WHERE author_id = ${did}
          AND url IS NOT NULL
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      )
      SELECT COUNT(*) AS links_only_you_saved
      FROM my_urls m
      WHERE NOT EXISTS (
        SELECT 1
        FROM cards c
        WHERE c.url = m.url
          AND c.author_id <> ${did}
          AND c.created_at >= '2026-01-01'
          AND c.created_at < '2027-01-01'
      )
    `);
  }

  /** 16. Open collections you contributed to in 2026, ranked by count */
  async getContributedCollections(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT c.id::text AS collection_id, c.name, c.author_id AS owner_did, COUNT(cc.id) AS contribution_count
      FROM collection_cards cc
      JOIN collections c ON c.id = cc.collection_id
      WHERE cc.added_by = ${did}
        AND c.author_id <> ${did}
        AND c.access_type = 'OPEN'
        AND cc.added_at >= '2026-01-01'
        AND cc.added_at < '2027-01-01'
      GROUP BY c.id, c.name, c.author_id
      ORDER BY contribution_count DESC, c.name ASC
    `);
  }

  /**
   * 17. Count of links you interacted with first in 2026. Your qualifying
   * first touch can be a save OR a URL-side connection; requires at least
   * one other interactor on the URL.
   */
  async getLinksFirstInteractedCount(did: string): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      WITH touches AS (
        SELECT url, author_id AS did, created_at
        FROM cards
        WHERE url IS NOT NULL
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
        UNION ALL
        SELECT source_value, curator_id, created_at
        FROM connections
        WHERE source_type = 'URL'
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
        UNION ALL
        SELECT target_value, curator_id, created_at
        FROM connections
        WHERE target_type = 'URL'
          AND created_at >= '2026-01-01'
          AND created_at < '2027-01-01'
      ),
      first_touch AS (
        SELECT url, did, MIN(created_at) AS first_at
        FROM touches
        GROUP BY url, did
      )
      SELECT COUNT(*) AS links_first_interacted
      FROM (
        SELECT m.url
        FROM first_touch m
        JOIN first_touch o
          ON o.url = m.url
         AND o.did <> m.did
        WHERE m.did = ${did}
        GROUP BY m.url, m.first_at
        HAVING m.first_at <= MIN(o.first_at)
      ) winners
    `);
  }

  /** 18. Contributions you received on your open collections in 2026 */
  async getOpenCollectionContributionsReceived(
    did: string,
  ): Promise<EndOfYearRow[]> {
    return this.db.execute<EndOfYearRow>(sql`
      SELECT COUNT(*) AS open_collection_contributions_received
      FROM collection_cards cc
      JOIN collections c ON c.id = cc.collection_id
      WHERE c.author_id = ${did}
        AND c.access_type = 'OPEN'
        AND cc.added_by <> ${did}
        AND cc.added_at >= '2026-01-01'
        AND cc.added_at < '2027-01-01'
    `);
  }
}

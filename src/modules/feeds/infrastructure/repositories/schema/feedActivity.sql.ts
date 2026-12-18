import {
  pgTable,
  text,
  timestamp,
  jsonb,
  uuid,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const feedActivities = pgTable(
  'feed_activities',
  {
    id: uuid('id').primaryKey(),
    actorId: text('actor_id').notNull(), // The DID of the user who performed the activity
    cardId: text('card_id'), // Extracted card ID for faster deduplication queries (CARD_COLLECTED)
    connectionId: text('connection_id'), // Extracted connection ID for faster queries (CONNECTION_CREATED)
    type: text('type').notNull(), // The type of activity (e.g., 'CARD_COLLECTED', 'CONNECTION_CREATED')
    metadata: jsonb('metadata').notNull(), // Activity-specific metadata
    urlType: text('url_type'), // Optional URL type from the card
    source: text('source'), // Optional source - 'margin' for Margin content, null for Cosmik
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    // Index for filtering by activity type
    typeIdx: index('feed_activities_type_idx').on(table.type),
    // Index for filtering by URL type
    urlTypeIdx: index('feed_activities_url_type_idx').on(table.urlType),
    // Index for sorting by creation date (most recent first)
    createdAtIdx: index('feed_activities_created_at_idx').on(
      table.createdAt.desc(),
    ),
    // Composite index for common query patterns (type + createdAt)
    typeCreatedAtIdx: index('feed_activities_type_created_at_idx').on(
      table.type,
      table.createdAt.desc(),
    ),
    // Composite index for URL type filtering with date sorting
    urlTypeCreatedAtIdx: index('feed_activities_url_type_created_at_idx').on(
      table.urlType,
      table.createdAt.desc(),
    ),
    // Composite index for filtering by both type and URL type with date sorting
    typeUrlTypeCreatedAtIdx: index(
      'feed_activities_type_url_type_created_at_idx',
    ).on(table.type, table.urlType, table.createdAt.desc()),
    // Index for deduplication queries (actor + card + time)
    dedupIdx: index('feed_activities_dedup_idx').on(
      table.actorId,
      table.cardId,
      table.createdAt.desc(),
    ),
    // Index for card-based queries
    cardIdIdx: index('feed_activities_card_id_idx').on(table.cardId),
    // Index for connection-based queries
    connectionIdIdx: index('feed_activities_connection_id_idx').on(
      table.connectionId,
    ),
    // Index for filtering by source (Margin content)
    sourceIdx: index('feed_activities_source_idx').on(table.source),
    // Tag-filtered feeds match tagged collection ids against the activity's
    // denormalized collectionIds (jsonb ?| containment)
    collectionIdsIdx: index('feed_activities_collection_ids_gin').using(
      'gin',
      sql`(${table.metadata} -> 'collectionIds')`,
    ),
  }),
);

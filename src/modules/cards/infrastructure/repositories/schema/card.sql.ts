import {
  pgTable,
  text,
  timestamp,
  jsonb,
  uuid,
  integer,
  index,
  type PgTableWithColumns,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { publishedRecords } from './publishedRecord.sql';

export const cards: PgTableWithColumns<any> = pgTable(
  'cards',
  {
    id: uuid('id').primaryKey(),
    authorId: text('author_id').notNull(),
    type: text('type').notNull(), // URL, NOTE, ANNOTATION
    contentData: jsonb('content_data').notNull(),
    url: text('url'), // Optional URL field for all card types
    urlType: text('url_type'), // Optional URL type field (article, video, etc.)
    parentCardId: uuid('parent_card_id').references(() => cards.id),
    viaCardId: uuid('via_card_id').references(() => cards.id),
    publishedRecordId: uuid('published_record_id').references(
      () => publishedRecords.id,
    ),
    libraryCount: integer('library_count').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => {
    return {
      // Critical for findUsersUrlCardByUrl queries
      authorUrlIdx: index('cards_author_url_idx').on(table.authorId, table.url),

      // For general card queries by author
      authorIdIdx: index('cards_author_id_idx').on(table.authorId),

      // Performance indexes
      // Optimizes sorting cards by type and update time in query results
      typeUpdatedAtIdx: index('idx_cards_type_updated_at').on(
        table.type,
        table.updatedAt.desc(),
      ),
      // Index for getLibrariesForUrl and getCollectionsWithUrl - fast URL+type lookups
      urlTypeIdx: index('idx_cards_url_type').on(table.url, table.type),
      // Index for filtering by URL type
      urlTypeFilterIdx: index('idx_cards_url_type_filter').on(table.urlType),
      // Partial index for finding NOTE cards by parent - only indexes NOTE type cards
      parentTypeIdx: index('idx_cards_parent_type')
        .on(table.parentCardId, table.type)
        .where(sql`type = 'NOTE'`),
      // Index for time-series queries on created_at
      createdAtIdx: index('idx_cards_created_at').on(table.createdAt),
      // Composite index for getUserEngagementStats optimization
      authorCreatedAtIdx: index('idx_cards_author_created_at').on(
        table.authorId,
        table.createdAt,
      ),
      // Composite index for getContentBreakdownStats optimization
      createdAtUrlTypeIdx: index('idx_cards_created_at_url_type').on(
        table.createdAt,
        table.urlType,
      ),
      // Index for AT-URI resolution joins from published_records
      publishedRecordIdIdx: index('idx_cards_published_record_id')
        .on(table.publishedRecordId)
        .where(sql`published_record_id IS NOT NULL`),
      // Trigram index for tag queries over note text (NOTE -> text,
      // ANNOTATION -> note); must match the cardNoteText expression in
      // DrizzleTagQueryRepository
      noteTextTrgmIdx: index('idx_cards_note_text_trgm').using(
        'gin',
        sql`(CASE WHEN type = 'ANNOTATION' THEN content_data ->> 'note' ELSE content_data ->> 'text' END) gin_trgm_ops`,
      ),
    };
  },
);

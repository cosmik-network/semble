import {
  pgTable,
  text,
  timestamp,
  uuid,
  index,
  jsonb,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { publishedRecords } from './publishedRecord.sql';
import { cards } from './card.sql';

export const connections = pgTable(
  'connections',
  {
    id: uuid('id').primaryKey(),
    curatorId: text('curator_id').notNull(),
    sourceType: text('source_type').notNull(), // 'URL' or 'CARD'
    sourceValue: text('source_value').notNull(), // URL string or Card UUID
    sourceUrlMetadata: jsonb('source_url_metadata'), // URL metadata when source is a URL
    targetType: text('target_type').notNull(), // 'URL' or 'CARD'
    targetValue: text('target_value').notNull(), // URL string or Card UUID
    targetUrlMetadata: jsonb('target_url_metadata'), // URL metadata when target is a URL
    connectionType: text('connection_type'), // SUPPORTS, OPPOSES, etc.
    note: text('note'),
    publishedRecordId: uuid('published_record_id').references(
      () => publishedRecords.id,
    ),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => {
    return {
      // Critical for querying connections by curator
      curatorIdIdx: index('connections_curator_id_idx').on(table.curatorId),

      // For finding connections from a source
      sourceIdx: index('connections_source_idx').on(
        table.sourceType,
        table.sourceValue,
      ),

      // For finding connections to a target
      targetIdx: index('connections_target_idx').on(
        table.targetType,
        table.targetValue,
      ),

      // For paginated listings
      createdAtIdx: index('connections_created_at_idx').on(
        table.createdAt.desc(),
      ),

      // Composite index for curator's connections sorted by time
      curatorCreatedAtIdx: index('connections_curator_created_at_idx').on(
        table.curatorId,
        table.createdAt.desc(),
      ),
      // Composite index for getContentBreakdownStats optimization
      createdAtConnectionTypeIdx: index(
        'idx_connections_created_at_connection_type',
      ).on(table.createdAt, table.connectionType),
      // Supports the exact-duplicate lookup. The note is deliberately not
      // indexed - notes run to 1000 chars and would risk the btree row-size
      // limit. These four columns narrow to a handful of rows, and the note
      // is compared against those from the heap.
      curatorClaimIdx: index('connections_curator_claim_idx').on(
        table.curatorId,
        table.sourceValue,
        table.targetValue,
        table.connectionType,
      ),

      // Index for AT-URI resolution joins from published_records
      publishedRecordIdIdx: index('idx_connections_published_record_id')
        .on(table.publishedRecordId)
        .where(sql`published_record_id IS NOT NULL`),
      // Trigram index for tag queries over the note. GIN has no btree-style
      // row-size limit, so the 1000-char note length that rules out the
      // curatorClaimIdx note column is fine here.
      noteTrgmIdx: index('idx_connections_note_trgm').using(
        'gin',
        sql`(note) gin_trgm_ops`,
      ),
    };
  },
);

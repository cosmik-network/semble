import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const syncStatuses = pgTable(
  'sync_statuses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    curatorId: text('curator_id').notNull(),
    syncType: text('sync_type').notNull().default('account'),
    syncState: text('sync_state').notNull(),
    lastSyncedAt: timestamp('last_synced_at'),
    lastSyncAttemptAt: timestamp('last_sync_attempt_at'),
    syncErrorMessage: text('sync_error_message'),
    recordsProcessed: integer('records_processed'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sync_statuses_curator_id_sync_type_key').on(
      table.curatorId,
      table.syncType,
    ),
  ],
);

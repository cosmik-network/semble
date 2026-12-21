import { sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

export async function createTestSchema(db: PostgresJsDatabase) {
  // Create extensions
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
  // Trigram ops for the tag-query GIN indexes below
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

  // Create tables in dependency order using raw SQL with proper column names
  const tableCreationQueries = [
    // Users table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      handle TEXT,
      linked_at TIMESTAMP WITH TIME ZONE NOT NULL,
      last_login_at TIMESTAMP WITH TIME ZONE NOT NULL
    )`,

    // Published records table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS published_records (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      uri TEXT NOT NULL,
      cid TEXT NOT NULL,
      recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      UNIQUE(uri, cid)
    )`,

    // Cards table (references published_records and self-references)
    sql`CREATE TABLE IF NOT EXISTS cards (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      author_id TEXT NOT NULL,
      type TEXT NOT NULL,
      content_data JSONB NOT NULL,
      url TEXT,
      url_type TEXT,
      parent_card_id UUID REFERENCES cards(id),
      via_card_id UUID REFERENCES cards(id),
      published_record_id UUID REFERENCES published_records(id),
      library_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // Library memberships table (references cards and published_records)
    sql`CREATE TABLE IF NOT EXISTS library_memberships (
      card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      published_record_id UUID REFERENCES published_records(id),
      PRIMARY KEY (card_id, user_id)
    )`,

    // Collections table (references published_records)
    sql`CREATE TABLE IF NOT EXISTS collections (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      author_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      access_type TEXT NOT NULL,
      card_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      published_record_id UUID REFERENCES published_records(id)
    )`,

    // Collection collaborators table (references collections)
    sql`CREATE TABLE IF NOT EXISTS collection_collaborators (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      collaborator_id TEXT NOT NULL,
      UNIQUE(collection_id, collaborator_id)
    )`,

    // Collection cards table (references collections, cards, and published_records)
    sql`CREATE TABLE IF NOT EXISTS collection_cards (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      added_by TEXT NOT NULL,
      added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      via_card_id UUID REFERENCES cards(id),
      published_record_id UUID REFERENCES published_records(id),
      UNIQUE(collection_id, card_id)
    )`,
    sql`
    CREATE TABLE IF NOT EXISTS feed_activities (
      id UUID PRIMARY KEY,
      actor_id TEXT NOT NULL,
      card_id TEXT,
      connection_id TEXT,
      type TEXT NOT NULL,
      metadata JSONB NOT NULL,
      url_type TEXT,
      source TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )`,

    // Notifications table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS notifications (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      recipient_user_id TEXT NOT NULL,
      actor_user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      metadata JSONB NOT NULL,
      read BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // Sync statuses table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS sync_statuses (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      curator_id TEXT NOT NULL,
      sync_type TEXT NOT NULL DEFAULT 'account',
      sync_state TEXT NOT NULL,
      last_synced_at TIMESTAMP WITH TIME ZONE,
      last_sync_attempt_at TIMESTAMP WITH TIME ZONE,
      sync_error_message TEXT,
      records_processed INTEGER,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT sync_statuses_curator_id_sync_type_key UNIQUE (curator_id, sync_type)
    )`,

    // Firehose cursors table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS firehose_cursors (
      id TEXT PRIMARY KEY,
      time_us BIGINT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )`,

    // Follows table (references published_records)
    sql`CREATE TABLE IF NOT EXISTS follows (
      follower_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      published_record_id UUID REFERENCES published_records(id),
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      is_subscribed BOOLEAN NOT NULL DEFAULT false,
      subscribed_at TIMESTAMP WITH TIME ZONE,
      subscription_scopes JSONB,
      PRIMARY KEY (follower_id, target_id, target_type)
    )`,

    // Connections table (references published_records)
    sql`CREATE TABLE IF NOT EXISTS connections (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      curator_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      source_value TEXT NOT NULL,
      source_url_metadata JSONB,
      target_type TEXT NOT NULL,
      target_value TEXT NOT NULL,
      target_url_metadata JSONB,
      connection_type TEXT,
      note TEXT,
      published_record_id UUID REFERENCES published_records(id),
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // API keys table (references users)
    sql`CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_did TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      prefix TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      last_used_at TIMESTAMP,
      expires_at TIMESTAMP,
      revoked BOOLEAN NOT NULL DEFAULT false
    )`,

    // Following feed items table (references feed_activities)
    sql`CREATE TABLE IF NOT EXISTS following_feed_items (
      user_id TEXT NOT NULL,
      activity_id UUID NOT NULL REFERENCES feed_activities(id) ON DELETE CASCADE,
      created_at TIMESTAMP NOT NULL,
      PRIMARY KEY (user_id, activity_id)
    )`,

    // API request logs table (no dependencies)
    sql`CREATE TABLE IF NOT EXISTS api_request_logs (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_did TEXT NOT NULL,
      method TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      source TEXT NOT NULL,
      auth_method TEXT NOT NULL,
      status INTEGER NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // Onboarding state table (references users) - one row per user, one column per field
    sql`CREATE TABLE IF NOT EXISTS onboarding_state (
      user_id TEXT PRIMARY KEY REFERENCES users(id),
      onboarding_state TEXT,
      topics_selected TEXT[],
      links_suggested TEXT[],
      links_selected TEXT[],
      suggested_accounts TEXT[],
      suggested_collections TEXT[],
      followed_accounts TEXT[],
      followed_collections TEXT[],
      first_cards TEXT[],
      first_collection TEXT,
      first_connection TEXT,
      pwa_clicked TIMESTAMP WITH TIME ZONE,
      ios_shortcut_clicked TIMESTAMP WITH TIME ZONE,
      browser_extension_clicked TIMESTAMP WITH TIME ZONE,
      mcp_clicked TIMESTAMP WITH TIME ZONE,
      save_modal_guide_completed TIMESTAMP WITH TIME ZONE,
      connection_creation_modal_completed TIMESTAMP WITH TIME ZONE,
      semble_page_navigation_completed TIMESTAMP WITH TIME ZONE,
      intention TEXT[],
      referral_source TEXT[],
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // Canvases table (canvas board metadata; documents live in object storage)
    sql`CREATE TABLE IF NOT EXISTS canvases (
      id UUID PRIMARY KEY,
      owner_did TEXT NOT NULL,
      name TEXT NOT NULL,
      tldraw_version TEXT NOT NULL,
      link_count INTEGER NOT NULL DEFAULT 0,
      revision INTEGER NOT NULL DEFAULT 0,
      schema_sequences JSONB NOT NULL DEFAULT '{}'::jsonb,
      document_key TEXT,
      has_thumbnail BOOLEAN NOT NULL DEFAULT false,
      share_token TEXT,
      shared_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,

    // Annotation selectors table (canonical storage for annotation card selectors;
    // ANNOTATION card content_data holds only the note)
    sql`CREATE TABLE IF NOT EXISTS annotation_selectors (
      id UUID PRIMARY KEY,
      card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      selector_type TEXT NOT NULL,
      ordinal INTEGER NOT NULL,
      exact TEXT NOT NULL,
      exact_normalized TEXT NOT NULL,
      annotation_cid TEXT NOT NULL,
      prefix TEXT,
      suffix TEXT,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )`,
  ];

  // Execute table creation queries in order
  for (const query of tableCreationQueries) {
    await db.execute(query);
  }

  // Create indexes
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS idx_user_cards ON library_memberships(user_id)`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS idx_card_users ON library_memberships(card_id)`,
  );

  // Performance indexes
  // Covering index for getUrlCardsOfUser - avoids table lookups by including cardId
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_library_memberships_user_type_covering 
    ON library_memberships(user_id, added_at DESC) 
    INCLUDE (card_id)
  `);

  // Optimizes sorting cards by type and update time in query results
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_type_updated_at 
    ON cards(type, updated_at DESC)
  `);

  // Index for getLibrariesForUrl and getCollectionsWithUrl - fast URL+type lookups with card ID included
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_url_type 
    ON cards(url, type) INCLUDE (id)
  `);

  // Index for filtering by URL type
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_url_type_filter 
    ON cards(url_type)
  `);

  // Covering index for getCardsInCollection - sorted by add time with cardId included
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collection_cards_collection_added 
    ON collection_cards(collection_id, added_at DESC) 
    INCLUDE (card_id)
  `);

  // Partial index for finding NOTE cards by parent - only indexes NOTE type cards
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_parent_type 
    ON cards(parent_card_id, type) WHERE type = 'NOTE'
  `);

  // Covering index for finding collections containing a card - avoids table lookups
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collection_cards_card_collection
    ON collection_cards(card_id) INCLUDE (collection_id)
  `);
  // Indexes for AT-URI resolution joins from published_records
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_published_record_id
    ON cards(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collections_published_record_id
    ON collections(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collection_cards_published_record_id
    ON collection_cards(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_connections_published_record_id
    ON connections(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_published_record_id
    ON follows(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_library_memberships_published_record_id
    ON library_memberships(published_record_id) WHERE published_record_id IS NOT NULL
  `);
  // Feed activities indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_type_idx ON feed_activities(type);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_url_type_idx ON feed_activities(url_type);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_created_at_idx ON feed_activities(created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_type_created_at_idx ON feed_activities(type, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_url_type_created_at_idx ON feed_activities(url_type, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_type_url_type_created_at_idx ON feed_activities(type, url_type, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_dedup_idx ON feed_activities(actor_id, card_id, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_card_id_idx ON feed_activities(card_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_connection_id_idx ON feed_activities(connection_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_feed_activities_actor_id ON feed_activities(actor_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_source_idx ON feed_activities(source);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS feed_activities_collection_ids_gin
    ON feed_activities USING gin ((metadata->'collectionIds'));
  `);

  // Index for efficient AT URI look ups
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS published_records_uri_idx ON published_records(uri);
  `);

  // Notifications table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS notifications_recipient_idx ON notifications(recipient_user_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS notifications_recipient_created_at_idx ON notifications(recipient_user_id, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS notifications_recipient_unread_partial_idx ON notifications(recipient_user_id) WHERE read = false;
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS notifications_actor_idx ON notifications(actor_user_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS notifications_metadata_card_id_idx ON notifications((metadata->>'cardId'));
  `);

  // Cards table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS cards_author_url_idx ON cards(author_id, url);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS cards_author_id_idx ON cards(author_id);
  `);
  // New indexes for stats query optimization
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_created_at ON cards(created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_author_created_at ON cards(author_id, created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_created_at_url_type ON cards(created_at, url_type);
  `);
  // Trigram index for tag queries over note text (matches the cardNoteText
  // CASE expression in DrizzleTagQueryRepository and idx_cards_note_text_trgm)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_cards_note_text_trgm
    ON cards USING gin ((CASE WHEN type = 'ANNOTATION' THEN content_data ->> 'note' ELSE content_data ->> 'text' END) gin_trgm_ops);
  `);

  // Collections table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS collections_author_id_idx ON collections(author_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS collections_author_updated_at_idx ON collections(author_id, updated_at);
  `);
  // New indexes for stats query optimization
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collections_created_at ON collections(created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collections_author_created_at ON collections(author_id, created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collections_created_at_access_type ON collections(created_at, access_type);
  `);
  // Trigram index for tag queries over collection descriptions
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collections_description_trgm
    ON collections USING gin (description gin_trgm_ops);
  `);

  // Collection cards table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS collection_cards_card_id_idx ON collection_cards(card_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collection_cards_added_by_added_at ON collection_cards(added_by, added_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_collection_cards_added_at ON collection_cards(added_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS collection_cards_collection_id_idx ON collection_cards(collection_id);
  `);

  // Follows table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_target_created_at ON follows(target_id, target_type, created_at DESC);
  `);
  // New indexes for stats query optimization
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_created_at ON follows(created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_follower_created_at ON follows(follower_id, created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_follows_follower_subscribed ON follows(follower_id, is_subscribed, subscribed_at);
  `);

  // Connections table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_curator_id_idx ON connections(curator_id);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_source_idx ON connections(source_type, source_value);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_target_idx ON connections(target_type, target_value);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_created_at_idx ON connections(created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_curator_created_at_idx ON connections(curator_id, created_at DESC);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS connections_curator_claim_idx ON connections(curator_id, source_value, target_value, connection_type);
  `);
  // New indexes for stats query optimization
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_connections_created_at_connection_type ON connections(created_at, connection_type);
  `);
  // Trigram index for tag queries over connection notes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_connections_note_trgm
    ON connections USING gin (note gin_trgm_ops);
  `);

  // Following feed items indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_following_feed_user_time ON following_feed_items(user_id, created_at DESC);
  `);

  // API request logs indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS api_request_logs_created_at_idx ON api_request_logs(created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS api_request_logs_source_created_at_idx ON api_request_logs(source, created_at);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS api_request_logs_user_created_at_idx ON api_request_logs(user_did, created_at);
  `);

  // API keys indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS api_keys_user_did_idx ON api_keys(user_did);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS api_keys_token_hash_idx ON api_keys(token_hash);
  `);

  // Canvases table indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS canvases_owner_idx ON canvases(owner_did);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS canvases_owner_updated_idx ON canvases(owner_did, updated_at DESC);
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS canvases_share_token_idx ON canvases(share_token);
  `);

  // Annotation selectors table indexes
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS annotation_selectors_card_ordinal_uniq
    ON annotation_selectors(card_id, ordinal);
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_annotation_selectors_cid
    ON annotation_selectors(annotation_cid);
  `);
}

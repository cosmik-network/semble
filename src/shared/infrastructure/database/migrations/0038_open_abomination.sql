CREATE INDEX "idx_cards_note_text_trgm" ON "cards" USING gin ((CASE WHEN type = 'ANNOTATION' THEN content_data ->> 'note' ELSE content_data ->> 'text' END) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "idx_collections_description_trgm" ON "collections" USING gin ((description) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "idx_connections_note_trgm" ON "connections" USING gin ((note) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "feed_activities_collection_ids_gin" ON "feed_activities" USING gin (("metadata" -> 'collectionIds'));
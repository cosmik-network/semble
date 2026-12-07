ALTER TABLE "sync_statuses"
DROP CONSTRAINT "sync_statuses_curator_id_unique";
--> statement-breakpoint
ALTER TABLE "sync_statuses"
ADD COLUMN "sync_type" text DEFAULT 'account' NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "sync_statuses_curator_id_sync_type_key" ON "sync_statuses" USING btree ("curator_id", "sync_type");
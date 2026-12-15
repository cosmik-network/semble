CREATE TABLE "annotation_selectors" (
	"id" uuid PRIMARY KEY NOT NULL,
	"card_id" uuid NOT NULL,
	"selector_type" text NOT NULL,
	"ordinal" integer NOT NULL,
	"exact" text NOT NULL,
	"exact_normalized" text NOT NULL,
	"annotation_cid" text NOT NULL,
	"prefix" text,
	"suffix" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "annotation_selectors" ADD CONSTRAINT "annotation_selectors_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "annotation_selectors_card_ordinal_uniq" ON "annotation_selectors" USING btree ("card_id","ordinal");--> statement-breakpoint
CREATE INDEX "idx_annotation_selectors_cid" ON "annotation_selectors" USING btree ("annotation_cid");
-- 0080 · what the things of a BOM cost to buy, and the items every new design has.
--
-- `bom_rate`: what a company saved of a thing it buys, for every design that has no rate of its own:
-- the amount, the tax and the supplier, each empty where nobody said it. The rate of a kilo of steel
-- stays the price book's and that of a catalog item the catalog's; their rows here hold the tax and
-- the supplier alone. `design_bom_rate`: the same, typed for one design. `bom_item`: an item given to
-- every new design, with no money in it.
--
-- All three tenant-scoped, all four. A rate is replaced or emptied, never deleted: SELECT, INSERT and
-- UPDATE for `app_user`. An item is taken off again: DELETE too, and the audit log keeps who did it.
--
-- Additive: three tables, three values on the audit vocabulary and two subject kinds, which no row of an
-- older release holds.
ALTER TYPE "public"."audit_event_type" ADD VALUE 'bom.rate_saved' BEFORE 'price_book.version_published';--> statement-breakpoint
ALTER TYPE "public"."audit_event_type" ADD VALUE 'bom.item_saved' BEFORE 'price_book.version_published';--> statement-breakpoint
ALTER TYPE "public"."audit_event_type" ADD VALUE 'bom.item_removed' BEFORE 'price_book.version_published';--> statement-breakpoint
ALTER TYPE "public"."subject_kind" ADD VALUE 'bom_rate';--> statement-breakpoint
ALTER TYPE "public"."subject_kind" ADD VALUE 'bom_item';--> statement-breakpoint
CREATE TABLE "bom_item" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"thing" text NOT NULL,
	"item" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "bom_item_item_is_object" CHECK (jsonb_typeof("bom_item"."item") = 'object')
);
--> statement-breakpoint
CREATE TABLE "bom_rate" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"thing" text NOT NULL,
	"amount" numeric(14, 3),
	"tax_pct" numeric(5, 2),
	"supplier" text,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "bom_rate_amount_not_negative" CHECK ("bom_rate"."amount" >= 0),
	CONSTRAINT "bom_rate_tax_is_a_share" CHECK ("bom_rate"."tax_pct" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "design_bom_rate" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"thing" text NOT NULL,
	"amount" numeric(14, 3),
	"tax_pct" numeric(5, 2),
	"supplier" text,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "design_bom_rate_amount_not_negative" CHECK ("design_bom_rate"."amount" >= 0),
	CONSTRAINT "design_bom_rate_tax_is_a_share" CHECK ("design_bom_rate"."tax_pct" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "bom_item" ADD CONSTRAINT "bom_item_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bom_item" ADD CONSTRAINT "bom_item_updated_by_user_account_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bom_rate" ADD CONSTRAINT "bom_rate_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bom_rate" ADD CONSTRAINT "bom_rate_updated_by_user_account_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_bom_rate" ADD CONSTRAINT "design_bom_rate_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_bom_rate" ADD CONSTRAINT "design_bom_rate_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_bom_rate" ADD CONSTRAINT "design_bom_rate_updated_by_user_account_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bom_item_tenant_thing_key" ON "bom_item" USING btree ("tenant_id","thing");--> statement-breakpoint
CREATE UNIQUE INDEX "bom_rate_tenant_thing_key" ON "bom_rate" USING btree ("tenant_id","thing");--> statement-breakpoint
CREATE UNIQUE INDEX "design_bom_rate_tenant_design_thing_key" ON "design_bom_rate" USING btree ("tenant_id","design_id","thing");--> statement-breakpoint
ALTER TABLE "bom_item" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bom_item" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "bom_item_tenant" ON "bom_item" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "bom_item" TO app_user;--> statement-breakpoint
ALTER TABLE "bom_rate" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bom_rate" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "bom_rate_tenant" ON "bom_rate" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE "bom_rate" TO app_user;--> statement-breakpoint
ALTER TABLE "design_bom_rate" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_bom_rate" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_bom_rate_tenant" ON "design_bom_rate" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE "design_bom_rate" TO app_user;

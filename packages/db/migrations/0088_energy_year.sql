-- 0088 · a design's year: what the source of the sun says of it, and what a company loses of it.
--
-- `energy_plane_yield`: how the source came to a plane's year: its twelve months, the sun on the plane, what the
-- angle loses, how far one year stands from the next, and the years of weather it read. Each is empty where the
-- source did not say it, and in every row of before: those work as they did, and are asked again quietly.
-- Global reference data as before: SELECT alone for app_user; the server's own fill writes it on the admin path.
--
-- `energy_start`: the losses of a year that a company gives every new design. Tenant-scoped, all four. They are
-- replaced or emptied, never deleted: SELECT, INSERT and UPDATE for `app_user`.
--
-- Additive: empty columns, a table, and a value on each of two lists, which no row of an older release holds.
ALTER TYPE "public"."audit_event_type" ADD VALUE 'energy.start_saved' BEFORE 'price_book.version_published';--> statement-breakpoint
ALTER TYPE "public"."subject_kind" ADD VALUE 'energy_start' BEFORE 'design_paper';--> statement-breakpoint
CREATE TABLE "energy_start" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"losses" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "energy_start_losses_is_object" CHECK (jsonb_typeof("energy_start"."losses") = 'object')
);
--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "months_per_kwp" jsonb;--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "sun_kwh_m2" numeric(7, 2);--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "angle_percent" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "spread_kwh" numeric(7, 2);--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "year_from" smallint;--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD COLUMN "year_to" smallint;--> statement-breakpoint
ALTER TABLE "energy_start" ADD CONSTRAINT "energy_start_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "energy_start" ADD CONSTRAINT "energy_start_updated_by_user_account_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "energy_start_tenant_key" ON "energy_start" USING btree ("tenant_id");--> statement-breakpoint
ALTER TABLE "energy_plane_yield" ADD CONSTRAINT "energy_plane_yield_twelve_months" CHECK (jsonb_array_length("energy_plane_yield"."months_per_kwp") = 12);--> statement-breakpoint
ALTER TABLE "energy_start" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "energy_start" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "energy_start_tenant" ON "energy_start" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE "energy_start" TO app_user;

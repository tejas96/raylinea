-- 0085 · the pictures of the house in a proposal.
--
-- `design_version_house`: the pictures that the device takes of a design's 3D when its proposal is made, of one version of
-- the design. `proposal.house_cover`: the house is the proposal's cover, until a person picks another one. A proposal of
-- before keeps the cover it has: a person may have picked it, and nothing stored says so.
--
-- Tenant-scoped, all four. A picture is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: a type, a table and a column with a default. An older release reads none of them, and its proposals print as
-- they did.
CREATE TYPE "public"."house_picture" AS ENUM('cover', 'whole', 'top', 'close');--> statement-breakpoint
CREATE TABLE "design_version_house" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_version_id" uuid NOT NULL,
	"picture" "house_picture" NOT NULL,
	"file_id" uuid NOT NULL,
	"google_map" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "proposal" ADD COLUMN "house_cover" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "proposal" ALTER COLUMN "house_cover" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "design_version_house" ADD CONSTRAINT "design_version_house_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_house" ADD CONSTRAINT "design_version_house_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_house" ADD CONSTRAINT "design_version_house_file_id_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_house" ADD CONSTRAINT "design_version_house_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_house_tenant_version_picture_key" ON "design_version_house" USING btree ("tenant_id","design_version_id","picture");--> statement-breakpoint
CREATE INDEX "design_version_house_file_idx" ON "design_version_house" USING btree ("file_id");--> statement-breakpoint
ALTER TABLE "design_version_house" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_version_house" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_version_house_tenant" ON "design_version_house" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_version_house" TO app_user;

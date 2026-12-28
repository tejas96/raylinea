-- 0086 · the sun and the shade on the house in a proposal.
--
-- `house_picture`: seven more pictures of a version of a design, the sun on its panels from straight above: over the
-- year, and at three hours of the longest and the shortest day. `design_version_sun`: what was worked out with them.
--
-- `proposal_template_settings.sections_included`: a company that saved its list gets the new page switched on, last, as
-- the list of one that saved none has it. A list that holds it already stays.
--
-- Tenant-scoped, all four. What a version was given is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: an older release reads neither the kinds nor the table, sends a section it does not know back as it read it,
-- and prints its proposals as before.
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_year';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_longest_morning';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_longest_noon';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_longest_afternoon';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_shortest_morning';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_shortest_noon';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'sun_shortest_afternoon';--> statement-breakpoint
CREATE TABLE "design_version_sun" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_version_id" uuid NOT NULL,
	"facts" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "design_version_sun_facts_is_object" CHECK (jsonb_typeof("design_version_sun"."facts") = 'object')
);
--> statement-breakpoint
ALTER TABLE "design_version_sun" ADD CONSTRAINT "design_version_sun_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_sun" ADD CONSTRAINT "design_version_sun_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_sun" ADD CONSTRAINT "design_version_sun_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_sun_tenant_version_key" ON "design_version_sun" USING btree ("tenant_id","design_version_id");--> statement-breakpoint
ALTER TABLE "design_version_sun" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_version_sun" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_version_sun_tenant" ON "design_version_sun" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_version_sun" TO app_user;--> statement-breakpoint
UPDATE "proposal_template_settings" SET "sections_included" = array_append("sections_included", 'shade') WHERE NOT 'shade' = ANY("sections_included");

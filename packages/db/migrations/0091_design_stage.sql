-- 0091 · what the drawings of a design are for.
--
-- `design_stage`: for approval, for construction (with the version that the crew builds from) or as built, and the
-- changes on the site that a person wrote. The newest line of a design holds; a design with none is for approval.
--
-- Tenant-scoped, all four. A change of mind is a line of its own: SELECT and INSERT for `app_user`.
--
-- Additive: an older release reads neither the table nor what its papers say of it.
CREATE TYPE "public"."drawing_stage" AS ENUM('approval', 'construction', 'as_built');--> statement-breakpoint
CREATE TABLE "design_stage" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"stage" "drawing_stage" NOT NULL,
	"construction_version_id" uuid,
	"construction_at" timestamp with time zone,
	"changes" jsonb NOT NULL,
	"decided_at" timestamp with time zone NOT NULL,
	"decided_by" uuid NOT NULL,
	CONSTRAINT "design_stage_changes_is_array" CHECK (jsonb_typeof("design_stage"."changes") = 'array'),
	CONSTRAINT "design_stage_construction_has_its_day" CHECK (("design_stage"."construction_version_id" is null) = ("design_stage"."construction_at" is null)),
	CONSTRAINT "design_stage_construction_has_its_version" CHECK ("design_stage"."stage" <> 'construction' or "design_stage"."construction_version_id" is not null)
);
--> statement-breakpoint
ALTER TABLE "design_stage" ADD CONSTRAINT "design_stage_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_stage" ADD CONSTRAINT "design_stage_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_stage" ADD CONSTRAINT "design_stage_construction_version_id_design_version_id_fk" FOREIGN KEY ("construction_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_stage" ADD CONSTRAINT "design_stage_decided_by_user_account_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "design_stage_tenant_design_decided_idx" ON "design_stage" USING btree ("tenant_id","design_id","decided_at");--> statement-breakpoint
ALTER TABLE "design_stage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_stage" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_stage_tenant" ON "design_stage" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_stage" TO app_user;

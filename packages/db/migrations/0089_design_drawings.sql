-- 0089 · the drawings of a design, kept with its version.
--
-- `design_version_drawings`: the sheets of one version of a design as the server drew them, for the papers that show
-- them. The same sheets drawn again are the same row (`content_hash`); a version whose sheets come out another has
-- one row for each.
--
-- Tenant-scoped, all four. What was drawn is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: an older release reads neither the table nor the papers that name its rows.
CREATE TABLE "design_version_drawings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_version_id" uuid NOT NULL,
	"sheets" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "design_version_drawings_sheets_is_array" CHECK (jsonb_typeof("design_version_drawings"."sheets") = 'array')
);
--> statement-breakpoint
ALTER TABLE "design_version_drawings" ADD CONSTRAINT "design_version_drawings_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_drawings" ADD CONSTRAINT "design_version_drawings_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_drawings" ADD CONSTRAINT "design_version_drawings_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_drawings_tenant_version_content_key" ON "design_version_drawings" USING btree ("tenant_id","design_version_id","content_hash");--> statement-breakpoint
ALTER TABLE "design_version_drawings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_version_drawings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_version_drawings_tenant" ON "design_version_drawings" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_version_drawings" TO app_user;

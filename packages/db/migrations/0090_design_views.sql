-- 0090 · the pictures of a design's 3D, kept with its version for its drawings.
--
-- `design_version_view`: one picture of the 3D of a version of a design, by its name (`se`, `steel`, `2-close`), as a
-- device took it. The first one of a name stays: a paper that was sent goes on showing it.
--
-- Tenant-scoped, all four. A picture is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: an older release neither writes the table nor reads it.
CREATE TABLE "design_version_view" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_version_id" uuid NOT NULL,
	"view" text NOT NULL,
	"file_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "design_version_view" ADD CONSTRAINT "design_version_view_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_view" ADD CONSTRAINT "design_version_view_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_view" ADD CONSTRAINT "design_version_view_file_id_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version_view" ADD CONSTRAINT "design_version_view_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_view_tenant_version_view_key" ON "design_version_view" USING btree ("tenant_id","design_version_id","view");--> statement-breakpoint
CREATE INDEX "design_version_view_file_idx" ON "design_version_view" USING btree ("file_id");--> statement-breakpoint
ALTER TABLE "design_version_view" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_version_view" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_version_view_tenant" ON "design_version_view" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_version_view" TO app_user;

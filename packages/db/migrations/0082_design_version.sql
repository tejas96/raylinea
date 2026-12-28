-- 0082 · the versions of a design, and its job number.
--
-- `design_version`: a design as it was when a paper of it was made: its drawing, its site, its weather and what
-- was counted from it. The same content of one design is one row, so an undo leads back to the version it had.
-- `design_paper` names the version it is of; the papers of before this name none.
-- `design.job_number`: its place in the company's own series, given with its first version.
--
-- Tenant-scoped, all four. A version is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: one table, two columns that an older release never writes, and one counter kind it never asks for.
ALTER TYPE "public"."tenant_counter_kind" ADD VALUE 'design';--> statement-breakpoint
CREATE TABLE "design_version" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"saved_version" integer NOT NULL,
	"body" jsonb NOT NULL,
	"facts" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "design_version_number_counts" CHECK ("design_version"."number" >= 1),
	CONSTRAINT "design_version_saved_counts" CHECK ("design_version"."saved_version" >= 1),
	CONSTRAINT "design_version_body_is_object" CHECK (jsonb_typeof("design_version"."body") = 'object'),
	CONSTRAINT "design_version_facts_is_object" CHECK (jsonb_typeof("design_version"."facts") = 'object')
);
--> statement-breakpoint
ALTER TABLE "design" ADD COLUMN "job_number" integer;--> statement-breakpoint
ALTER TABLE "design_paper" ADD COLUMN "design_version_id" uuid;--> statement-breakpoint
ALTER TABLE "design_version" ADD CONSTRAINT "design_version_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version" ADD CONSTRAINT "design_version_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_version" ADD CONSTRAINT "design_version_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_tenant_design_number_key" ON "design_version" USING btree ("tenant_id","design_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "design_version_tenant_design_content_key" ON "design_version" USING btree ("tenant_id","design_id","content_hash");--> statement-breakpoint
ALTER TABLE "design_paper" ADD CONSTRAINT "design_paper_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_tenant_job_number_key" ON "design" USING btree ("tenant_id","job_number") WHERE "design"."job_number" is not null;--> statement-breakpoint
ALTER TABLE "design" ADD CONSTRAINT "design_job_number_counts" CHECK ("design"."job_number" is null or "design"."job_number" >= 1);--> statement-breakpoint
ALTER TABLE "design_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_version" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_version_tenant" ON "design_version" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_version" TO app_user;

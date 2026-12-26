-- 0081 · the papers of a design, as they were made.
--
-- `design_paper`: one paper — its reader, its words, its counts, and its money where it was made with
-- rates. The PDF and the Excel are read from it and kept as files under two subject kinds of their own.
-- The same content of one design is one row, so a second press makes no second paper.
--
-- Tenant-scoped, all four. A paper is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: one table and two subject kinds, which no row of an older release holds.
ALTER TYPE "public"."subject_kind" ADD VALUE 'design_paper';--> statement-breakpoint
ALTER TYPE "public"."subject_kind" ADD VALUE 'design_paper_excel';--> statement-breakpoint
CREATE TABLE "design_paper" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"with_rates" boolean NOT NULL,
	"content" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "design_paper_content_is_object" CHECK (jsonb_typeof("design_paper"."content") = 'object'),
	CONSTRAINT "design_paper_version_counts" CHECK ("design_paper"."version" >= 0)
);
--> statement-breakpoint
ALTER TABLE "design_paper" ADD CONSTRAINT "design_paper_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_paper" ADD CONSTRAINT "design_paper_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_paper" ADD CONSTRAINT "design_paper_created_by_user_account_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "design_paper_tenant_design_content_key" ON "design_paper" USING btree ("tenant_id","design_id","content_hash");--> statement-breakpoint
ALTER TABLE "design_paper" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_paper" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_paper_tenant" ON "design_paper" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_paper" TO app_user;

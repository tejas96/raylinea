-- 0083 · the two signs of a design, and who was asked for them.
--
-- `design_sign`: the log of who signed a design's steel or its electric part, sent it back, or took a sign back,
-- each of one version of it. `design_sign_ask`: who was asked to sign it; it opens that one design for them.
--
-- Tenant-scoped, all four. A line is never changed and never deleted: SELECT and INSERT for `app_user`.
--
-- Additive: two tables and two types that no older release reads.
CREATE TYPE "public"."design_sign_decision" AS ENUM('approved', 'returned', 'taken_back');--> statement-breakpoint
CREATE TYPE "public"."design_sign_kind" AS ENUM('steel', 'electric');--> statement-breakpoint
CREATE TABLE "design_sign" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"design_version_id" uuid NOT NULL,
	"kind" "design_sign_kind" NOT NULL,
	"decision" "design_sign_decision" NOT NULL,
	"said" jsonb NOT NULL,
	"sent_to" uuid,
	"paper_file_id" uuid,
	"decided_at" timestamp with time zone NOT NULL,
	"decided_by" uuid NOT NULL,
	CONSTRAINT "design_sign_said_is_object" CHECK (jsonb_typeof("design_sign"."said") = 'object'),
	CONSTRAINT "design_sign_sent_to_goes_with_returned" CHECK (("design_sign"."decision" = 'returned') = ("design_sign"."sent_to" is not null)),
	CONSTRAINT "design_sign_paper_goes_with_approved" CHECK ("design_sign"."paper_file_id" is null or "design_sign"."decision" = 'approved')
);
--> statement-breakpoint
CREATE TABLE "design_sign_ask" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"design_id" uuid NOT NULL,
	"asked_user_id" uuid NOT NULL,
	"note" text,
	"asked_at" timestamp with time zone NOT NULL,
	"asked_by" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_sent_to_user_account_id_fk" FOREIGN KEY ("sent_to") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_paper_file_id_file_id_fk" FOREIGN KEY ("paper_file_id") REFERENCES "public"."file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign" ADD CONSTRAINT "design_sign_decided_by_user_account_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign_ask" ADD CONSTRAINT "design_sign_ask_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign_ask" ADD CONSTRAINT "design_sign_ask_design_id_design_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."design"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign_ask" ADD CONSTRAINT "design_sign_ask_asked_user_id_user_account_id_fk" FOREIGN KEY ("asked_user_id") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_sign_ask" ADD CONSTRAINT "design_sign_ask_asked_by_user_account_id_fk" FOREIGN KEY ("asked_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "design_sign_tenant_design_decided_idx" ON "design_sign" USING btree ("tenant_id","design_id","kind","decided_at");--> statement-breakpoint
CREATE INDEX "design_sign_ask_tenant_design_asked_idx" ON "design_sign_ask" USING btree ("tenant_id","design_id","asked_at");--> statement-breakpoint
CREATE INDEX "design_sign_ask_tenant_person_idx" ON "design_sign_ask" USING btree ("tenant_id","asked_user_id","design_id");--> statement-breakpoint
ALTER TABLE "design_sign" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_sign" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_sign_tenant" ON "design_sign" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_sign" TO app_user;--> statement-breakpoint
ALTER TABLE "design_sign_ask" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "design_sign_ask" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "design_sign_ask_tenant" ON "design_sign_ask" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "design_sign_ask" TO app_user;

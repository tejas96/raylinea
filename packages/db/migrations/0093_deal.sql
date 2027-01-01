-- 0093 · the deal replaces the lead in the studio's tables.
--
-- `deal`: what the studio works for, one site of one customer. Here its id is the lead's. Each lead
-- of before gets its deal. Tenant-scoped, all four: tenant_id, an index leading with it, a
-- fail-closed policy, grants. SELECT and INSERT alone: nothing changes or removes a deal.
--
-- `deal_id` on the five tables that pointed at the lead, filled from `lead_id` and required.
--
-- Both releases work during the roll. The release before writes and reads `lead_id`; this one writes
-- and reads `deal_id`. `deal_and_lead_agree` fills the one a new row lacks, and makes the deal of a
-- lead that the release before wrote. The migration that drops `lead_id` drops it too.
--
-- The lead's indexes give way to the deal's: the two ids are equal in each row, so the unique ones
-- still hold both releases to the same rule.
CREATE TABLE "deal" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "deal" ADD CONSTRAINT "deal_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "deal_tenant_idx" ON "deal" USING btree ("tenant_id","id");--> statement-breakpoint
ALTER TABLE "deal" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "deal" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "deal_tenant" ON "deal" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT ON TABLE "deal" TO app_user;--> statement-breakpoint
INSERT INTO "deal" ("id", "tenant_id", "created_at") SELECT "id", "tenant_id", "created_at" FROM "lead";--> statement-breakpoint
ALTER TABLE "design" ADD COLUMN "deal_id" uuid;--> statement-breakpoint
ALTER TABLE "proposal" ADD COLUMN "deal_id" uuid;--> statement-breakpoint
ALTER TABLE "customer_link" ADD COLUMN "deal_id" uuid;--> statement-breakpoint
ALTER TABLE "callback_request" ADD COLUMN "deal_id" uuid;--> statement-breakpoint
ALTER TABLE "customer_question" ADD COLUMN "deal_id" uuid;--> statement-breakpoint
UPDATE "design" SET "deal_id" = "lead_id";--> statement-breakpoint
UPDATE "proposal" SET "deal_id" = "lead_id";--> statement-breakpoint
UPDATE "customer_link" SET "deal_id" = "lead_id";--> statement-breakpoint
UPDATE "callback_request" SET "deal_id" = "lead_id";--> statement-breakpoint
UPDATE "customer_question" SET "deal_id" = "lead_id";--> statement-breakpoint
ALTER TABLE "design" ALTER COLUMN "deal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "design" ALTER COLUMN "lead_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "proposal" ALTER COLUMN "deal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "proposal" ALTER COLUMN "lead_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_link" ALTER COLUMN "deal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_link" ALTER COLUMN "lead_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "callback_request" ALTER COLUMN "deal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "callback_request" ALTER COLUMN "lead_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_question" ALTER COLUMN "deal_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_question" ALTER COLUMN "lead_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "callback_request" ADD CONSTRAINT "callback_request_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_link" ADD CONSTRAINT "customer_link_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_question" ADD CONSTRAINT "customer_question_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design" ADD CONSTRAINT "design_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposal" ADD CONSTRAINT "proposal_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE FUNCTION "deal_and_lead_agree"() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.deal_id := coalesce(NEW.deal_id, NEW.lead_id);
  NEW.lead_id := coalesce(NEW.lead_id, NEW.deal_id);
  INSERT INTO deal (id, tenant_id, created_at) VALUES (NEW.deal_id, NEW.tenant_id, now()) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "design_deal_and_lead_agree" BEFORE INSERT ON "design" FOR EACH ROW EXECUTE FUNCTION "deal_and_lead_agree"();--> statement-breakpoint
CREATE TRIGGER "proposal_deal_and_lead_agree" BEFORE INSERT ON "proposal" FOR EACH ROW EXECUTE FUNCTION "deal_and_lead_agree"();--> statement-breakpoint
CREATE TRIGGER "customer_link_deal_and_lead_agree" BEFORE INSERT ON "customer_link" FOR EACH ROW EXECUTE FUNCTION "deal_and_lead_agree"();--> statement-breakpoint
CREATE TRIGGER "callback_request_deal_and_lead_agree" BEFORE INSERT ON "callback_request" FOR EACH ROW EXECUTE FUNCTION "deal_and_lead_agree"();--> statement-breakpoint
CREATE TRIGGER "customer_question_deal_and_lead_agree" BEFORE INSERT ON "customer_question" FOR EACH ROW EXECUTE FUNCTION "deal_and_lead_agree"();--> statement-breakpoint
DROP INDEX "customer_link_tenant_lead_idx";--> statement-breakpoint
DROP INDEX "customer_link_one_per_contact_key";--> statement-breakpoint
DROP INDEX "customer_link_one_for_the_customer_key";--> statement-breakpoint
DROP INDEX "design_tenant_lead_idx";--> statement-breakpoint
DROP INDEX "design_lead_ordinal_key";--> statement-breakpoint
DROP INDEX "design_one_recommended_per_lead_key";--> statement-breakpoint
DROP INDEX "proposal_tenant_lead_idx";--> statement-breakpoint
DROP INDEX "proposal_one_draft_per_lead_key";--> statement-breakpoint
CREATE INDEX "customer_link_tenant_deal_idx" ON "customer_link" USING btree ("tenant_id","deal_id");--> statement-breakpoint
CREATE INDEX "design_tenant_deal_idx" ON "design" USING btree ("tenant_id","deal_id","updated_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "design_deal_ordinal_key" ON "design" USING btree ("tenant_id","deal_id","ordinal");--> statement-breakpoint
CREATE UNIQUE INDEX "design_one_recommended_per_deal_key" ON "design" USING btree ("tenant_id","deal_id") WHERE "design"."recommended";--> statement-breakpoint
CREATE INDEX "proposal_tenant_deal_idx" ON "proposal" USING btree ("tenant_id","deal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "proposal_one_draft_per_deal_key" ON "proposal" USING btree ("tenant_id","deal_id") WHERE "proposal"."status" = 'draft' and "proposal"."latest_version" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_link_one_per_contact_key" ON "customer_link" USING btree ("tenant_id","deal_id","contact_id") WHERE "customer_link"."status" = 'active' and "customer_link"."contact_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_link_one_for_the_customer_key" ON "customer_link" USING btree ("tenant_id","deal_id") WHERE "customer_link"."status" = 'active' and "customer_link"."for_customer";

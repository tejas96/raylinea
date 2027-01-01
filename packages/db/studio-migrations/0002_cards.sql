-- 0002 · what a product tells the studio: its companies, its people, its customers.
--
-- Only the studio's database has these six. `product` and `product_key` are global and unreachable:
-- no grant, the admin path alone. The four others are tenant-scoped, all four: tenant_id, an index
-- leading with it, a fail-closed policy, grants.
CREATE TYPE "public"."deal_card_state" AS ENUM('open', 'closed', 'won');--> statement-breakpoint
CREATE TYPE "public"."deal_segment" AS ENUM('residential', 'commercial');--> statement-breakpoint
CREATE TYPE "public"."roof_type" AS ENUM('rcc_flat', 'metal_shed', 'tile', 'ground_array');--> statement-breakpoint
CREATE TYPE "public"."studio_access" AS ENUM('editor', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."supply_phase" AS ENUM('single', 'three');--> statement-breakpoint
CREATE TABLE "product" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"origins" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "product_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "product_key" (
	"id" uuid PRIMARY KEY NOT NULL,
	"product_id" uuid NOT NULL,
	"key_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_card" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"product_id" uuid NOT NULL,
	"external_ref" text NOT NULL,
	"card_number" bigint NOT NULL,
	"last_card" jsonb NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	CONSTRAINT "company_card_number_not_negative" CHECK ("company_card"."card_number" >= 0)
);
--> statement-breakpoint
CREATE TABLE "person_card" (
	"tenant_id" uuid NOT NULL,
	"user_account_id" uuid NOT NULL,
	"external_ref" text NOT NULL,
	"access" "studio_access" NOT NULL,
	"sees_all" boolean NOT NULL,
	"last_card" jsonb NOT NULL,
	CONSTRAINT "person_card_tenant_id_user_account_id_pk" PRIMARY KEY("tenant_id","user_account_id")
);
--> statement-breakpoint
CREATE TABLE "deal_card" (
	"deal_id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"external_ref" text NOT NULL,
	"card_number" bigint NOT NULL,
	"last_card" jsonb NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"state" "deal_card_state" NOT NULL,
	"won_at" timestamp with time zone,
	"won_proposal_version_id" uuid,
	"owner_user_id" uuid,
	"seen_by" uuid[] DEFAULT '{}' NOT NULL,
	"customer_id" uuid NOT NULL,
	"customer_ref" text,
	"customer_name" text NOT NULL,
	"customer_phone_e164" text,
	"city" text,
	"preferred_language" "ui_language",
	"do_not_call" boolean DEFAULT false NOT NULL,
	"segment" "deal_segment",
	"roof_type" "roof_type",
	"monthly_bill_minor" bigint,
	"consumer_number" text,
	"application_number" text,
	"site_name" text,
	"site_address" text,
	"site_area" text,
	"site_district" text,
	"site_latitude" numeric(9, 6),
	"site_longitude" numeric(9, 6),
	"site_utility" text,
	"supply_phase" "supply_phase",
	"sanctioned_load_kw" numeric(8, 2),
	CONSTRAINT "deal_card_number_not_negative" CHECK ("deal_card"."card_number" >= 0),
	CONSTRAINT "deal_card_won_has_its_day" CHECK (("deal_card"."state" = 'won') = ("deal_card"."won_at" is not null)),
	CONSTRAINT "deal_card_version_only_when_won" CHECK ("deal_card"."won_proposal_version_id" is null or "deal_card"."state" = 'won'),
	CONSTRAINT "deal_card_bill_not_negative" CHECK ("deal_card"."monthly_bill_minor" >= 0),
	CONSTRAINT "deal_card_load_above_zero" CHECK ("deal_card"."sanctioned_load_kw" > 0),
	CONSTRAINT "deal_card_pin_whole" CHECK (("deal_card"."site_latitude" is null) = ("deal_card"."site_longitude" is null)),
	CONSTRAINT "deal_card_pin_on_globe" CHECK ("deal_card"."site_latitude" between -90 and 90 and "deal_card"."site_longitude" between -180 and 180),
	CONSTRAINT "deal_card_district_has_its_area" CHECK ("deal_card"."site_district" is null or "deal_card"."site_area" is not null)
);
--> statement-breakpoint
CREATE TABLE "deal_contact" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"external_ref" text NOT NULL,
	"name" text NOT NULL,
	"removed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "product_key" ADD CONSTRAINT "product_key_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_card" ADD CONSTRAINT "company_card_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_card" ADD CONSTRAINT "company_card_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_card" ADD CONSTRAINT "person_card_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_card" ADD CONSTRAINT "person_card_user_account_id_user_account_id_fk" FOREIGN KEY ("user_account_id") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_deal_id_deal_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_won_proposal_version_id_proposal_version_id_fk" FOREIGN KEY ("won_proposal_version_id") REFERENCES "public"."proposal_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_owner_user_id_user_account_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_contact" ADD CONSTRAINT "deal_contact_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "product_key_hash_key" ON "product_key" USING btree ("key_hash");--> statement-breakpoint
CREATE INDEX "product_key_product_idx" ON "product_key" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "company_card_product_ref_key" ON "company_card" USING btree ("product_id","external_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "person_card_tenant_ref_key" ON "person_card" USING btree ("tenant_id","external_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "deal_card_tenant_ref_key" ON "deal_card" USING btree ("tenant_id","external_ref");--> statement-breakpoint
CREATE INDEX "deal_card_tenant_customer_idx" ON "deal_card" USING btree ("tenant_id","customer_id");--> statement-breakpoint
CREATE INDEX "deal_card_tenant_owner_idx" ON "deal_card" USING btree ("tenant_id","owner_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "deal_contact_tenant_customer_ref_key" ON "deal_contact" USING btree ("tenant_id","customer_id","external_ref");--> statement-breakpoint
ALTER TABLE "company_card" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "company_card" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "company_card_tenant" ON "company_card" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT ON TABLE "company_card" TO app_user;--> statement-breakpoint
ALTER TABLE "person_card" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "person_card" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "person_card_tenant" ON "person_card" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT ON TABLE "person_card" TO app_user;--> statement-breakpoint
ALTER TABLE "deal_card" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "deal_card" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "deal_card_tenant" ON "deal_card" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE "deal_card" TO app_user;--> statement-breakpoint
ALTER TABLE "deal_contact" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "deal_contact" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "deal_contact_tenant" ON "deal_contact" FOR ALL TO app_user
  USING ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenant_id" = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE "deal_contact" TO app_user;

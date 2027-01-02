-- A company without a tax number says so, and answers a doubt about a number once.
ALTER TABLE "company_profile" ADD COLUMN "has_no_tax_number" boolean NOT NULL DEFAULT false;
ALTER TABLE "company_profile" ADD COLUMN "answered_doubts" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "company_profile" DROP CONSTRAINT "company_profile_log_days_range";
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_log_days_range" CHECK ("log_days" BETWEEN 90 AND 7300);

-- The licences and entries of a company: several of one kind, each with its region and its last day.
CREATE TABLE "company_registration" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"type" text NOT NULL,
	"number" text NOT NULL,
	"region" text,
	"issuer" text,
	"valid_until" date,
	"reminded_for" date,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE INDEX "company_registration_tenant_idx" ON "company_registration" ("tenant_id", "type", "id");
CREATE INDEX "company_registration_ends_idx" ON "company_registration" ("valid_until") WHERE "valid_until" IS NOT NULL;
SELECT arm_company_table('company_registration');
SELECT link_company_rows('company_registration', 'updated_by', 'membership');

-- Where the company is paid. One of them stands on its invoices.
CREATE TABLE "company_account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"fields" jsonb NOT NULL,
	"is_on_invoices" boolean NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone
);
CREATE INDEX "company_account_tenant_idx" ON "company_account" ("tenant_id", "id");
CREATE UNIQUE INDEX "company_account_on_invoices_key" ON "company_account" ("tenant_id") WHERE "is_on_invoices";
SELECT arm_company_table('company_account');
SELECT link_company_rows('company_account', 'updated_by', 'membership');

-- Whom a person only looks at stands apart from whom they act as, so no older release takes a look for acting.
ALTER TABLE "session" ADD COLUMN "looking_membership_id" uuid REFERENCES "membership" ("id");
UPDATE "session" SET "looking_membership_id" = "acting_membership_id", "acting_membership_id" = NULL WHERE "is_looking";
CREATE INDEX "session_looking_role_idx" ON "session" ("looking_role_id") WHERE "looking_role_id" IS NOT NULL;

-- The numbers of a company have a right of their own now. Whoever changed them until today goes on.
UPDATE "role" SET "rights" = array_append("rights", 'company.numbers')
WHERE ('company.edit' = ANY ("rights") OR "preset" = 'accounts') AND NOT 'company.numbers' = ANY ("rights");

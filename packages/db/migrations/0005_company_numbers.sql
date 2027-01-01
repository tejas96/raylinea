-- The official numbers of a company beside its tax registrations, its own money year, and how it
-- numbers its papers.

ALTER TABLE "company_profile" ADD COLUMN "company_numbers" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "company_profile" ADD COLUMN "money_year_start_month" integer;
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_money_year" CHECK ("money_year_start_month" BETWEEN 1 AND 12);

-- The counter can stand above the highest number that a paper has, and never below it.
ALTER TABLE "number_series" ADD COLUMN "given_number" integer DEFAULT 0 NOT NULL;
UPDATE "number_series" SET "given_number" = "last_number";
ALTER TABLE "number_series" ADD CONSTRAINT "number_series_given_behind" CHECK ("given_number" BETWEEN 0 AND "last_number");

CREATE TABLE "number_format" (
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"pattern" text NOT NULL,
	"digits" integer NOT NULL,
	"restarts" text NOT NULL,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	PRIMARY KEY ("tenant_id", "kind")
);
SELECT arm_company_table('number_format');
SELECT link_company_rows('number_format', 'updated_by', 'membership');

-- A company in a country without a market pack of its own works by the general one (`ZZ`), and says itself
-- what the pack of a country would: where it is, what its tax is called and how high it is, and how it
-- writes a date. NULL stands for what nobody said, and never for zero. All are NULL in any other market.
ALTER TABLE "tenant" ADD COLUMN "country_code" text
  CONSTRAINT "tenant_country_code_shape" CHECK ("country_code" ~ '^[A-Z]{2}$');
ALTER TABLE "company_profile" ADD COLUMN "tax_name" text;
-- In basis points: 1600 is 16 %.
ALTER TABLE "company_profile" ADD COLUMN "tax_rate" integer
  CONSTRAINT "company_profile_tax_rate_range" CHECK ("tax_rate" BETWEEN 0 AND 10000);
ALTER TABLE "company_profile" ADD COLUMN "date_form" text;

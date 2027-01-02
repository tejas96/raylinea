-- 0004 · a product sends what every new proposal of a company starts with.
--
-- The facts go into the settings tables that every proposal reads. Here is only the product's own count
-- of that record, so a late call is ignored. 0: none was taken yet.
ALTER TABLE "company_card" ADD COLUMN "defaults_number" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "company_card" ADD CONSTRAINT "company_card_defaults_number_not_negative" CHECK ("company_card"."defaults_number" >= 0);

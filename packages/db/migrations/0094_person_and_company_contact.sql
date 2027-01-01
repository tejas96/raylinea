-- 0094 · a person without a login phone, and the company's own contact lines.
--
-- The studio's own database (`studio-migrations/`) holds people who came from another product and
-- never sign in with a phone, and the two databases have one definition of each shared table.
--
-- `phone_e164` stays the login and stays unique; it may now be empty. Here every account still has
-- one: sign-up writes it. `contact_phone_e164` is a phone that is only shown. It is not unique.
--
-- The release before runs on this shape: it always writes `phone_e164` and names no new column.
ALTER TABLE "user_account" ALTER COLUMN "phone_e164" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_account" ADD COLUMN "contact_phone_e164" text;--> statement-breakpoint
ALTER TABLE "business_profile" ADD COLUMN "phone_e164" text;--> statement-breakpoint
ALTER TABLE "business_profile" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "business_profile" ADD COLUMN "website" text;

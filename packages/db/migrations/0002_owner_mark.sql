-- The twelve fixed roles go. One mark stays on the membership: the person who made the company.
ALTER TABLE "tenant_membership" ADD COLUMN "is_owner" boolean NOT NULL DEFAULT false;
UPDATE "tenant_membership" m SET "is_owner" = true
	WHERE EXISTS (SELECT 1 FROM "membership_role" r WHERE r.membership_id = m.id AND r.role_preset = 'epc_owner');
-- No default: every insert says which it is.
ALTER TABLE "tenant_membership" ALTER COLUMN "is_owner" DROP DEFAULT;
-- One owner per company. A database where a company has two is refused here, unchanged.
CREATE UNIQUE INDEX "tenant_membership_one_owner_key" ON "tenant_membership" USING btree ("tenant_id") WHERE "tenant_membership"."is_owner";

DROP TABLE "invitation_role";
DROP TABLE "membership_role";
DROP TYPE "public"."role_preset";

-- `change_payload` held a role change and nothing else. An entry that records one is a company's own
-- record, so none is deleted here: a database that holds one is refused by the cast, unchanged.
ALTER TABLE "audit_log_entry" ALTER COLUMN "event_type" SET DATA TYPE text;
DROP TYPE "public"."audit_event_type";
CREATE TYPE "public"."audit_event_type" AS ENUM('auth.signed_in', 'auth.signed_out', 'auth.signed_out_everywhere', 'team.member_deactivated', 'team.invite_sent', 'team.invite_revoked', 'team.invite_accepted');
ALTER TABLE "audit_log_entry" ALTER COLUMN "event_type" SET DATA TYPE "public"."audit_event_type" USING "event_type"::"public"."audit_event_type";
ALTER TABLE "audit_log_entry" DROP COLUMN "change_payload";

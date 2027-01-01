-- Only what keeps companies apart stays: the company row, the outbox, and the market facts. The old
-- accounts, sign-in, members, invites, change log, notices and files go; sign-in and the company's own
-- details are built new.
--
-- A database that holds an account or a company is refused here, unchanged: nothing of a person is
-- deleted by a migration. Give the app a new, empty database. The lock comes first, so a sign-up that is
-- still running ends before the check, and the check sees it.
LOCK TABLE "user_account", "tenant", "otp_challenge" IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM "user_account") OR EXISTS (SELECT 1 FROM "tenant") OR EXISTS (SELECT 1 FROM "otp_challenge") THEN
		RAISE EXCEPTION 'this database holds accounts, companies or sign-in codes; use a new, empty one';
	END IF;
END $$;

-- One statement, so the keys and policies between these tables go with them.
DROP TABLE "member_photo", "file", "notification", "audit_log_entry", "invitation", "tenant_membership", "session", "otp_challenge", "auth_identity", "user_account";

-- The company keeps its id, its one market and its one currency. Its two other indexes go with their columns.
ALTER TABLE "tenant"
	DROP COLUMN "company_name",
	DROP COLUMN "city",
	DROP COLUMN "default_language",
	DROP COLUMN "timezone",
	DROP COLUMN "creation_key",
	DROP COLUMN "creation_fingerprint";

DROP TYPE "public"."audit_actor_kind", "public"."audit_event_type", "public"."storage_provider", "public"."login_provider", "public"."measurement_system", "public"."membership_status", "public"."otp_channel", "public"."platform_kind", "public"."invitation_status", "public"."notification_type", "public"."subject_kind", "public"."ui_language";

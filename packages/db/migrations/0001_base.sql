-- 0001 · the base: country facts, accounts and sign-in, companies and their people, invites, the
-- change log, notices, files and the job outbox. Schema only: no row is inserted here. The market
-- pack is published by its command; accounts and companies are written by the app.
--
-- The database starts at this file. One that holds the product's earlier migrations is refused by
-- the first CREATE TYPE below, with nothing changed: the base needs an empty database.
--
-- Tenancy, table by table (the roles come from infra/postgres/init/01-roles.sql):
--   market_pack, market_pack_version       READABLE GLOBAL: SELECT for app_user, no RLS; the
--                                          publish command on the admin path is the only writer.
--   tenant, user_account                   ARMED: RLS enabled and forced, one SELECT policy; every
--                                          write runs on the admin path.
--   auth_identity, otp_challenge, session  UNREACHABLE: no grant to app_user, the admin path alone.
--   every other table                      TENANT-SCOPED, all four: tenant_id, an index leading
--                                          with it, a fail-closed policy, explicit grants.
-- Every enum mirrors a tuple in packages/domain; the enum-parity invariant proves the pairs equal.

CREATE TYPE "public"."audit_actor_kind" AS ENUM('tenant_user', 'platform_staff');
CREATE TYPE "public"."audit_event_type" AS ENUM('auth.signed_in', 'auth.signed_out', 'auth.signed_out_everywhere', 'team.roles_changed', 'team.member_deactivated', 'team.invite_sent', 'team.invite_revoked', 'team.invite_accepted');
CREATE TYPE "public"."storage_provider" AS ENUM('local');
CREATE TYPE "public"."login_provider" AS ENUM('google');
CREATE TYPE "public"."measurement_system" AS ENUM('metric', 'imperial');
CREATE TYPE "public"."membership_status" AS ENUM('invited', 'active', 'deactivated');
CREATE TYPE "public"."otp_channel" AS ENUM('sms', 'voice');
CREATE TYPE "public"."platform_kind" AS ENUM('web', 'mobile');
CREATE TYPE "public"."role_preset" AS ENUM('epc_owner', 'sales_manager', 'sales_executive', 'survey_engineer', 'design_engineer', 'project_manager', 'field_technician', 'installation_team_member', 'hr_admin', 'finance', 'operations', 'marketing');
CREATE TYPE "public"."invitation_status" AS ENUM('pending', 'accepted', 'declined', 'expired', 'revoked');
CREATE TYPE "public"."notification_type" AS ENUM('join_requested', 'invite_declined', 'reinvite_requested');
CREATE TYPE "public"."subject_kind" AS ENUM('user_account', 'tenant_membership', 'invitation');
CREATE TYPE "public"."ui_language" AS ENUM('en', 'hi', 'mr');

CREATE TABLE "market_pack" (
	"market_code" text PRIMARY KEY NOT NULL,
	CONSTRAINT "market_pack_market_code_alpha2" CHECK ("market_pack"."market_code" ~ '^[A-Z]{2}$')
);

CREATE TABLE "market_pack_version" (
	"market_code" text NOT NULL,
	"revision" integer NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"pack" jsonb NOT NULL,
	CONSTRAINT "market_pack_version_market_code_revision_pk" PRIMARY KEY("market_code","revision"),
	CONSTRAINT "market_pack_version_revision_positive" CHECK ("market_pack_version"."revision" >= 1)
);

CREATE TABLE "tenant" (
	"id" uuid PRIMARY KEY NOT NULL,
	"company_name" text NOT NULL,
	"city" text NOT NULL,
	"market_code" text NOT NULL,
	"currency_code" text NOT NULL,
	"default_language" "ui_language" NOT NULL,
	"timezone" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"creation_key" uuid,
	"creation_fingerprint" text
);

CREATE TABLE "user_account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone_e164" text NOT NULL,
	"name" text,
	"interface_language" "ui_language" NOT NULL,
	"unit_preference" "measurement_system" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "user_account_phone_e164_unique" UNIQUE("phone_e164")
);

CREATE TABLE "auth_identity" (
	"user_account_id" uuid NOT NULL,
	"provider" "login_provider" NOT NULL,
	"subject" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "auth_identity_provider_subject_pk" PRIMARY KEY("provider","subject"),
	CONSTRAINT "auth_identity_account_provider_unique" UNIQUE("user_account_id","provider")
);

CREATE TABLE "otp_challenge" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone_e164" text NOT NULL,
	"code_hash" text NOT NULL,
	"channel" "otp_channel" NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"failed_verifies" integer NOT NULL,
	"verified_at" timestamp with time zone,
	"invalidated_at" timestamp with time zone,
	"delivery_failed_at" timestamp with time zone
);

CREATE TABLE "session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_account_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"platform_kind" "platform_kind" NOT NULL,
	"active_tenant_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"last_foreground_activity_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "session_token_hash_unique" UNIQUE("token_hash")
);

CREATE TABLE "tenant_membership" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"user_account_id" uuid NOT NULL,
	"status" "membership_status" NOT NULL,
	"last_active_at" timestamp with time zone,
	"authorization_version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);

CREATE TABLE "membership_role" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"role_preset" "role_preset" NOT NULL
);

CREATE TABLE "invitation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"inviter_user_id" uuid NOT NULL,
	"invitee_name" text NOT NULL,
	"invitee_phone_e164" text NOT NULL,
	"token_hash" text NOT NULL,
	"status" "invitation_status" NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"declined_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"reinvite_requested_at" timestamp with time zone,
	"creation_key" uuid,
	"creation_fingerprint" text
);

CREATE TABLE "invitation_role" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"role_preset" "role_preset" NOT NULL
);

CREATE TABLE "audit_log_entry" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"event_type" "audit_event_type" NOT NULL,
	"actor_kind" "audit_actor_kind" NOT NULL,
	"actor_ref" uuid NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"blocked" boolean NOT NULL,
	"subject_kind" "subject_kind" NOT NULL,
	"subject_ref" uuid NOT NULL,
	"change_payload" jsonb
);

CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"recipient_user_ref" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"subject_kind" "subject_kind" NOT NULL,
	"subject_ref" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"language" "ui_language" NOT NULL,
	"emitted_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone
);

CREATE TABLE "file" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"subject_kind" "subject_kind" NOT NULL,
	"subject_ref" uuid NOT NULL,
	"provider" "storage_provider" NOT NULL,
	"external_id" text NOT NULL,
	"content_type" text NOT NULL,
	"byte_size" bigint NOT NULL,
	"checksum_sha256" text NOT NULL,
	"uploaded_by" uuid NOT NULL,
	"declared_at" timestamp with time zone NOT NULL,
	"uploaded_at" timestamp with time zone,
	"creation_key" uuid,
	"creation_fingerprint" text,
	CONSTRAINT "file_byte_size_positive" CHECK ("file"."byte_size" >= 1),
	CONSTRAINT "file_content_type_known" CHECK ("file"."content_type" in ('image/png', 'image/jpeg'))
);

CREATE TABLE "member_photo" (
	"membership_id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

CREATE TABLE "orchestration_outbox" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"workflow" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"dispatched_at" timestamp with time zone
);

ALTER TABLE "market_pack_version" ADD CONSTRAINT "market_pack_version_market_code_market_pack_market_code_fk" FOREIGN KEY ("market_code") REFERENCES "public"."market_pack"("market_code");
ALTER TABLE "tenant" ADD CONSTRAINT "tenant_market_code_market_pack_market_code_fk" FOREIGN KEY ("market_code") REFERENCES "public"."market_pack"("market_code");
ALTER TABLE "auth_identity" ADD CONSTRAINT "auth_identity_user_account_id_user_account_id_fk" FOREIGN KEY ("user_account_id") REFERENCES "public"."user_account"("id");
ALTER TABLE "session" ADD CONSTRAINT "session_user_account_id_user_account_id_fk" FOREIGN KEY ("user_account_id") REFERENCES "public"."user_account"("id");
ALTER TABLE "session" ADD CONSTRAINT "session_active_tenant_id_tenant_id_fk" FOREIGN KEY ("active_tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "tenant_membership" ADD CONSTRAINT "tenant_membership_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "tenant_membership" ADD CONSTRAINT "tenant_membership_user_account_id_user_account_id_fk" FOREIGN KEY ("user_account_id") REFERENCES "public"."user_account"("id");
ALTER TABLE "membership_role" ADD CONSTRAINT "membership_role_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "membership_role" ADD CONSTRAINT "membership_role_membership_id_tenant_membership_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."tenant_membership"("id");
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_user_id_user_account_id_fk" FOREIGN KEY ("inviter_user_id") REFERENCES "public"."user_account"("id");
ALTER TABLE "invitation_role" ADD CONSTRAINT "invitation_role_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "invitation_role" ADD CONSTRAINT "invitation_role_invitation_id_invitation_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitation"("id");
ALTER TABLE "audit_log_entry" ADD CONSTRAINT "audit_log_entry_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "notification" ADD CONSTRAINT "notification_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "notification" ADD CONSTRAINT "notification_recipient_user_ref_user_account_id_fk" FOREIGN KEY ("recipient_user_ref") REFERENCES "public"."user_account"("id");
ALTER TABLE "file" ADD CONSTRAINT "file_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "file" ADD CONSTRAINT "file_uploaded_by_user_account_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user_account"("id");
ALTER TABLE "member_photo" ADD CONSTRAINT "member_photo_membership_id_tenant_membership_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."tenant_membership"("id");
ALTER TABLE "member_photo" ADD CONSTRAINT "member_photo_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");
ALTER TABLE "member_photo" ADD CONSTRAINT "member_photo_file_id_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."file"("id");
ALTER TABLE "orchestration_outbox" ADD CONSTRAINT "orchestration_outbox_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id");

CREATE UNIQUE INDEX "tenant_creation_key" ON "tenant" USING btree ("creation_key") WHERE "tenant"."creation_key" is not null;
CREATE INDEX "tenant_company_name_city_idx" ON "tenant" USING btree (lower("company_name"),lower("city"));
CREATE INDEX "otp_challenge_phone_issued_idx" ON "otp_challenge" USING btree ("phone_e164","issued_at" DESC NULLS LAST);
CREATE INDEX "session_user_account_idx" ON "session" USING btree ("user_account_id");
CREATE UNIQUE INDEX "tenant_membership_tenant_user_key" ON "tenant_membership" USING btree ("tenant_id","user_account_id");
CREATE INDEX "tenant_membership_tenant_status_active_idx" ON "tenant_membership" USING btree ("tenant_id","status","last_active_at");
CREATE INDEX "tenant_membership_user_account_idx" ON "tenant_membership" USING btree ("user_account_id");
CREATE UNIQUE INDEX "membership_role_tenant_membership_preset_key" ON "membership_role" USING btree ("tenant_id","membership_id","role_preset");
CREATE INDEX "membership_role_tenant_preset_idx" ON "membership_role" USING btree ("tenant_id","role_preset");
CREATE INDEX "membership_role_membership_idx" ON "membership_role" USING btree ("membership_id");
CREATE UNIQUE INDEX "invitation_tenant_creation_key" ON "invitation" USING btree ("tenant_id","creation_key") WHERE "invitation"."creation_key" is not null;
CREATE UNIQUE INDEX "invitation_token_hash_key" ON "invitation" USING btree ("token_hash");
CREATE INDEX "invitation_tenant_status_expires_idx" ON "invitation" USING btree ("tenant_id","status","expires_at");
CREATE INDEX "invitation_tenant_phone_idx" ON "invitation" USING btree ("tenant_id","invitee_phone_e164");
CREATE INDEX "invitation_tenant_sent_idx" ON "invitation" USING btree ("tenant_id","sent_at" DESC NULLS LAST);
CREATE UNIQUE INDEX "invitation_role_tenant_invitation_preset_key" ON "invitation_role" USING btree ("tenant_id","invitation_id","role_preset");
CREATE INDEX "invitation_role_invitation_idx" ON "invitation_role" USING btree ("invitation_id");
CREATE INDEX "audit_log_entry_tenant_occurred_idx" ON "audit_log_entry" USING btree ("tenant_id","occurred_at" DESC NULLS LAST);
CREATE INDEX "notification_tenant_recipient_emitted_idx" ON "notification" USING btree ("tenant_id","recipient_user_ref","emitted_at" DESC NULLS LAST);
CREATE INDEX "notification_emitted_idx" ON "notification" USING btree ("emitted_at");
CREATE UNIQUE INDEX "file_tenant_provider_external_key" ON "file" USING btree ("tenant_id","provider","external_id");
CREATE UNIQUE INDEX "file_tenant_creation_key" ON "file" USING btree ("tenant_id","creation_key") WHERE "file"."creation_key" is not null;
CREATE INDEX "file_tenant_subject_idx" ON "file" USING btree ("tenant_id","subject_kind","subject_ref");
CREATE INDEX "member_photo_tenant_membership_idx" ON "member_photo" USING btree ("tenant_id","membership_id");
CREATE INDEX "orchestration_outbox_tenant_created_idx" ON "orchestration_outbox" USING btree ("tenant_id","created_at");
CREATE INDEX "orchestration_outbox_undispatched_idx" ON "orchestration_outbox" USING btree ("created_at") WHERE "orchestration_outbox"."dispatched_at" is null;

-- Every company reads its market's pack; none writes it.
GRANT SELECT ON TABLE "market_pack", "market_pack_version" TO app_user;

-- The tenant pin is transaction-local (set_config … true) and NULLIF makes an unset pin match
-- nothing: fail closed. Every policy below renders exactly as the RLS checker's canonical list.
ALTER TABLE "tenant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tenant" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_own_row" ON "tenant" FOR SELECT TO app_user
	USING (id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT ON TABLE "tenant" TO app_user;

ALTER TABLE "user_account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_account" FORCE ROW LEVEL SECURITY;
CREATE POLICY "user_account_tenant_members" ON "user_account" FOR SELECT TO app_user
	USING (EXISTS (
		SELECT 1 FROM "tenant_membership" m
		WHERE m.user_account_id = "user_account".id
		  AND m.tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid));
GRANT SELECT ON TABLE "user_account" TO app_user;

ALTER TABLE "tenant_membership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tenant_membership" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_membership_tenant" ON "tenant_membership" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, UPDATE ON TABLE "tenant_membership" TO app_user;

ALTER TABLE "membership_role" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "membership_role" FORCE ROW LEVEL SECURITY;
CREATE POLICY "membership_role_tenant" ON "membership_role" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT, DELETE ON TABLE "membership_role" TO app_user;

ALTER TABLE "invitation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invitation" FORCE ROW LEVEL SECURITY;
CREATE POLICY "invitation_tenant" ON "invitation" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE ON TABLE "invitation" TO app_user;

ALTER TABLE "invitation_role" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invitation_role" FORCE ROW LEVEL SECURITY;
CREATE POLICY "invitation_role_tenant" ON "invitation_role" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT ON TABLE "invitation_role" TO app_user;

-- Append-only: no role holds UPDATE or DELETE.
ALTER TABLE "audit_log_entry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_log_entry" FORCE ROW LEVEL SECURITY;
CREATE POLICY "audit_log_entry_tenant" ON "audit_log_entry" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT ON TABLE "audit_log_entry" TO app_user;

-- A read mark is the one thing that ever changes.
ALTER TABLE "notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notification" FORCE ROW LEVEL SECURITY;
CREATE POLICY "notification_tenant" ON "notification" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT ON TABLE "notification" TO app_user;
GRANT UPDATE ("read_at") ON TABLE "notification" TO app_user;

-- The confirmation of the stored bytes is the one thing that ever changes.
ALTER TABLE "file" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "file" FORCE ROW LEVEL SECURITY;
CREATE POLICY "file_tenant" ON "file" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT ON TABLE "file" TO app_user;
GRANT UPDATE ("uploaded_at") ON TABLE "file" TO app_user;

ALTER TABLE "member_photo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_photo" FORCE ROW LEVEL SECURITY;
CREATE POLICY "member_photo_tenant" ON "member_photo" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "member_photo" TO app_user;

-- The dispatcher marks rows on the admin path; a tenant session never does.
ALTER TABLE "orchestration_outbox" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orchestration_outbox" FORCE ROW LEVEL SECURITY;
CREATE POLICY "orchestration_outbox_tenant" ON "orchestration_outbox" FOR ALL TO app_user
	USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
	WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT ON TABLE "orchestration_outbox" TO app_user;

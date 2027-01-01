-- People and their sign-in, companies with their roles and teams, the event spine, files, notices,
-- to-dos, number series and customer links.
--
-- Three functions keep each later table short. They run as the caller and only inside a migration.
--   arm_company_table('lead')                          a company's own rows: read and written by the app
--   arm_ledger_table('event')                          the same, but rows are only added
--   link_company_rows('lead', 'owner_id', 'membership')  a link that cannot point at another company's row

-- The company key, the key every link uses, and the wall: nobody sees a row without a company pinned.
CREATE FUNCTION "arm_company_rows"("target" regclass) RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
	own_company constant text := 'tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid';
	table_name text;
BEGIN
	SELECT relname INTO STRICT table_name FROM pg_class WHERE oid = target;
	IF NOT EXISTS (
		SELECT 1 FROM pg_attribute
		WHERE attrelid = target AND attname = 'tenant_id' AND attnotnull AND atttypid = 'uuid'::regtype
	) THEN
		RAISE EXCEPTION '% needs a column "tenant_id" uuid NOT NULL', target;
	END IF;
	-- Checked at the end of a transaction when one asks for it, so a company can be erased whole.
	EXECUTE format(
		'ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (tenant_id) REFERENCES tenant (id) DEFERRABLE INITIALLY IMMEDIATE',
		target, table_name || '_tenant_fk'
	);
	IF EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = target AND attname = 'id' AND NOT attisdropped) THEN
		EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I UNIQUE (tenant_id, id)', target, table_name || '_tenant_row_key');
	END IF;
	IF NOT EXISTS (
		SELECT 1 FROM pg_index i
		JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
		WHERE i.indrelid = target AND i.indpred IS NULL AND a.attname = 'tenant_id'
	) THEN
		RAISE EXCEPTION '% needs a key or an index that begins with tenant_id', target;
	END IF;
	EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
	EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', target);
	EXECUTE format('CREATE POLICY %I ON %s FOR ALL TO app_user USING (%s) WITH CHECK (%s)',
		table_name || '_own_company', target, own_company, own_company);
END $$;

CREATE FUNCTION "arm_company_table"("target" regclass) RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
	PERFORM arm_company_rows(target);
	EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE %s TO app_user', target);
END $$;

CREATE FUNCTION "arm_ledger_table"("target" regclass) RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
	PERFORM arm_company_rows(target);
	EXECUTE format('GRANT SELECT, INSERT ON TABLE %s TO app_user', target);
END $$;

CREATE FUNCTION "link_company_rows"("target" regclass, "column_name" text, "parent" regclass) RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
	table_name text;
BEGIN
	SELECT relname INTO STRICT table_name FROM pg_class WHERE oid = target;
	EXECUTE format(
		'ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (tenant_id, %I) REFERENCES %s (tenant_id, id) DEFERRABLE INITIALLY IMMEDIATE',
		target, table_name || '_' || column_name || '_fk', column_name, parent
	);
END $$;

REVOKE ALL ON FUNCTION "arm_company_rows"(regclass), "arm_company_table"(regclass), "arm_ledger_table"(regclass), "link_company_rows"(regclass, text, regclass) FROM PUBLIC;

-- The outbox was armed by hand in 0001; its link to the company waits like the others now.
ALTER TABLE "orchestration_outbox" ALTER CONSTRAINT "orchestration_outbox_tenant_id_tenant_id_fk" DEFERRABLE INITIALLY IMMEDIATE;

-- ── People and sign-in. No company owns these, so app_user holds nothing on them: the admin path alone. ──

CREATE TABLE "person" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone_e164" text,
	"password_hash" text,
	"password_changed_at" timestamp with time zone,
	"language" text NOT NULL,
	"look" text NOT NULL,
	"menu_look" text NOT NULL,
	"measurement_system" text,
	"created_at" timestamp with time zone NOT NULL,
	"delete_after" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "person_email_small" CHECK ("email" = lower("email")),
	CONSTRAINT "person_reachable" CHECK ("deleted_at" IS NOT NULL OR "email" IS NOT NULL OR "phone_e164" IS NOT NULL)
);
CREATE UNIQUE INDEX "person_email_key" ON "person" ("email");
CREATE UNIQUE INDEX "person_phone_key" ON "person" ("phone_e164");
CREATE INDEX "person_delete_after_idx" ON "person" ("delete_after") WHERE "delete_after" IS NOT NULL;

CREATE TABLE "password_reset" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL REFERENCES "person" ("id"),
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
CREATE UNIQUE INDEX "password_reset_token_hash_key" ON "password_reset" ("token_hash");
CREATE INDEX "password_reset_person_idx" ON "password_reset" ("person_id");

-- Who tried is kept as a hash: the row counts tries, and says nothing about a person.
CREATE TABLE "sign_in_attempt" (
	"id" uuid PRIMARY KEY NOT NULL,
	"act" text NOT NULL,
	"account_hash" text NOT NULL,
	"address_hash" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
CREATE INDEX "sign_in_attempt_account_idx" ON "sign_in_attempt" ("act", "account_hash", "at");
CREATE INDEX "sign_in_attempt_address_idx" ON "sign_in_attempt" ("act", "address_hash", "at");
CREATE INDEX "sign_in_attempt_at_idx" ON "sign_in_attempt" ("at");

-- ── The company and its people ──

CREATE TABLE "file" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"byte_size" bigint NOT NULL,
	"checksum_sha256" text NOT NULL,
	"provider" text NOT NULL,
	"subject_kind" text,
	"subject_id" uuid,
	"uploaded_by" uuid,
	"declared_at" timestamp with time zone NOT NULL,
	"uploaded_at" timestamp with time zone,
	CONSTRAINT "file_byte_size_positive" CHECK ("byte_size" >= 1),
	CONSTRAINT "file_subject_whole" CHECK (("subject_kind" IS NULL) = ("subject_id" IS NULL))
);
CREATE INDEX "file_tenant_subject_idx" ON "file" ("tenant_id", "subject_kind", "subject_id");
CREATE INDEX "file_unfinished_idx" ON "file" ("declared_at") WHERE "uploaded_at" IS NULL;
SELECT arm_company_table('file');

CREATE TABLE "company_profile" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"brand_name" text NOT NULL,
	"legal_name" text,
	"about" text,
	"colour" text,
	"logo_file_id" uuid,
	"address" jsonb NOT NULL,
	"tax_registrations" jsonb NOT NULL,
	"phone_e164" text,
	"email" text,
	"website" text,
	"time_zone" text NOT NULL,
	"measurement_system" text NOT NULL,
	"device_limit" integer,
	"log_days" integer NOT NULL,
	"delete_after" timestamp with time zone,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "company_profile_device_limit_positive" CHECK ("device_limit" >= 1),
	CONSTRAINT "company_profile_log_days_range" CHECK ("log_days" BETWEEN 90 AND 3650)
);
CREATE INDEX "company_profile_delete_after_idx" ON "company_profile" ("delete_after") WHERE "delete_after" IS NOT NULL;
SELECT arm_company_table('company_profile');
SELECT link_company_rows('company_profile', 'logo_file_id', 'file');

CREATE TABLE "role" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"preset" text NOT NULL,
	"is_ready" boolean NOT NULL,
	"name" text,
	"rights" text[] NOT NULL,
	"hidden_pages" text[] NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	-- A ready role without a name shows its own in the reader's language.
	CONSTRAINT "role_named" CHECK ("is_ready" OR "name" IS NOT NULL)
);
CREATE UNIQUE INDEX "role_tenant_name_key" ON "role" ("tenant_id", lower("name"));
CREATE UNIQUE INDEX "role_tenant_ready_key" ON "role" ("tenant_id", "preset") WHERE "is_ready";
SELECT arm_company_table('role');

-- Name, email, phone and photo stand here too: a company reads its people, and never the login itself.
CREATE TABLE "membership" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"person_id" uuid NOT NULL REFERENCES "person" ("id"),
	"role_id" uuid NOT NULL,
	"is_owner" boolean NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone_e164" text,
	"photo_file_id" uuid,
	"muted_notices" text[] NOT NULL,
	"joined_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone,
	"off_at" timestamp with time zone,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE UNIQUE INDEX "membership_tenant_person_key" ON "membership" ("tenant_id", "person_id");
CREATE UNIQUE INDEX "membership_one_owner_key" ON "membership" ("tenant_id") WHERE "is_owner";
CREATE INDEX "membership_tenant_role_idx" ON "membership" ("tenant_id", "role_id");
CREATE INDEX "membership_person_idx" ON "membership" ("person_id");
SELECT arm_company_table('membership');
SELECT link_company_rows('membership', 'role_id', 'role');
SELECT link_company_rows('membership', 'photo_file_id', 'file');
SELECT link_company_rows('membership', 'updated_by', 'membership');
SELECT link_company_rows('role', 'updated_by', 'membership');
SELECT link_company_rows('company_profile', 'updated_by', 'membership');
SELECT link_company_rows('file', 'uploaded_by', 'membership');

CREATE TABLE "session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL REFERENCES "person" ("id"),
	"token_hash" text NOT NULL,
	"active_tenant_id" uuid REFERENCES "tenant" ("id"),
	"acting_membership_id" uuid REFERENCES "membership" ("id"),
	"device" text NOT NULL,
	"address" text,
	"created_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
CREATE UNIQUE INDEX "session_token_hash_key" ON "session" ("token_hash");
CREATE INDEX "session_person_idx" ON "session" ("person_id");
CREATE INDEX "session_active_tenant_idx" ON "session" ("active_tenant_id");
CREATE INDEX "session_expires_idx" ON "session" ("expires_at");

CREATE TABLE "invitation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone_e164" text,
	"role_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"renewed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" uuid,
	"revoked_at" timestamp with time zone,
	"expiry_told_at" timestamp with time zone,
	CONSTRAINT "invitation_reachable" CHECK ("email" IS NOT NULL OR "phone_e164" IS NOT NULL)
);
CREATE UNIQUE INDEX "invitation_token_hash_key" ON "invitation" ("token_hash");
CREATE UNIQUE INDEX "invitation_tenant_email_open_key" ON "invitation" ("tenant_id", "email") WHERE "accepted_at" IS NULL AND "revoked_at" IS NULL;
CREATE UNIQUE INDEX "invitation_tenant_phone_open_key" ON "invitation" ("tenant_id", "phone_e164") WHERE "accepted_at" IS NULL AND "revoked_at" IS NULL;
CREATE INDEX "invitation_open_expires_idx" ON "invitation" ("expires_at") WHERE "accepted_at" IS NULL AND "revoked_at" IS NULL AND "expiry_told_at" IS NULL;
SELECT arm_company_table('invitation');
SELECT link_company_rows('invitation', 'role_id', 'role');
SELECT link_company_rows('invitation', 'invited_by', 'membership');
SELECT link_company_rows('invitation', 'accepted_by', 'membership');

-- ── The event spine. Names stand in the row: it says what was true at its moment. ──

CREATE TABLE "event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"type" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_label" text,
	"customer_id" uuid,
	"lead_id" uuid,
	"project_id" uuid,
	"actor_kind" text NOT NULL,
	"actor_id" uuid,
	"actor_name" text,
	"actor_role" text,
	-- Who really did it, when somebody acted as the person above.
	"acting_id" uuid,
	"acting_name" text,
	"changes" jsonb NOT NULL,
	"facts" jsonb NOT NULL,
	"address" text,
	"device" text,
	"request_id" text
);
CREATE INDEX "event_tenant_at_idx" ON "event" ("tenant_id", "at" DESC NULLS LAST, "id" DESC NULLS LAST);
CREATE INDEX "event_tenant_subject_idx" ON "event" ("tenant_id", "subject_kind", "subject_id", "at" DESC NULLS LAST);
CREATE INDEX "event_tenant_actor_idx" ON "event" ("tenant_id", "actor_id", "at" DESC NULLS LAST);
CREATE INDEX "event_tenant_customer_idx" ON "event" ("tenant_id", "customer_id", "at" DESC NULLS LAST) WHERE "customer_id" IS NOT NULL;
CREATE INDEX "event_tenant_lead_idx" ON "event" ("tenant_id", "lead_id", "at" DESC NULLS LAST) WHERE "lead_id" IS NOT NULL;
CREATE INDEX "event_tenant_project_idx" ON "event" ("tenant_id", "project_id", "at" DESC NULLS LAST) WHERE "project_id" IS NOT NULL;
SELECT arm_ledger_table('event');

CREATE TABLE "notice" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_label" text,
	"actor_name" text,
	"facts" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone
);
-- One line for one person about one event, however often its listener runs.
CREATE UNIQUE INDEX "notice_once_key" ON "notice" ("tenant_id", "event_id", "membership_id");
CREATE INDEX "notice_tenant_person_idx" ON "notice" ("tenant_id", "membership_id", "created_at" DESC NULLS LAST, "id" DESC NULLS LAST);
CREATE INDEX "notice_tenant_unread_idx" ON "notice" ("tenant_id", "membership_id") WHERE "read_at" IS NULL;
SELECT arm_company_table('notice');
SELECT link_company_rows('notice', 'membership_id', 'membership');

CREATE TABLE "task" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"title" text NOT NULL,
	"note" text,
	"assignee_id" uuid NOT NULL,
	"giver_id" uuid,
	"due_on" date,
	"due_time" text,
	"remind_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	"subject_kind" text,
	"subject_id" uuid,
	"customer_id" uuid,
	"lead_id" uuid,
	"project_id" uuid,
	-- What made it, when no person did: the same rule on the same event finds its task again.
	"source_key" text,
	"creation_key" uuid,
	"creation_fingerprint" text,
	"done_at" timestamp with time zone,
	"done_by" uuid,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	CONSTRAINT "task_time_has_day" CHECK ("due_time" IS NULL OR "due_on" IS NOT NULL),
	CONSTRAINT "task_subject_whole" CHECK (("subject_kind" IS NULL) = ("subject_id" IS NULL))
);
CREATE UNIQUE INDEX "task_tenant_creation_key" ON "task" ("tenant_id", "creation_key") WHERE "creation_key" IS NOT NULL;
CREATE UNIQUE INDEX "task_tenant_source_key" ON "task" ("tenant_id", "source_key") WHERE "source_key" IS NOT NULL;
CREATE INDEX "task_tenant_assignee_due_idx" ON "task" ("tenant_id", "assignee_id", "due_on");
CREATE INDEX "task_tenant_giver_due_idx" ON "task" ("tenant_id", "giver_id", "due_on");
CREATE INDEX "task_tenant_subject_idx" ON "task" ("tenant_id", "subject_kind", "subject_id");
CREATE INDEX "task_remind_idx" ON "task" ("remind_at") WHERE "reminded_at" IS NULL AND "done_at" IS NULL AND "archived_at" IS NULL;
SELECT arm_company_table('task');
SELECT link_company_rows('task', 'assignee_id', 'membership');
SELECT link_company_rows('task', 'giver_id', 'membership');
SELECT link_company_rows('task', 'done_by', 'membership');
SELECT link_company_rows('task', 'updated_by', 'membership');

-- The last number given, for each kind of paper and each period that counts from one again.
CREATE TABLE "number_series" (
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"period" text NOT NULL,
	"last_number" integer NOT NULL,
	PRIMARY KEY ("tenant_id", "kind", "period"),
	CONSTRAINT "number_series_counts_up" CHECK ("last_number" >= 0)
);
SELECT arm_company_table('number_series');

-- A secret address for a customer. Only its hash is here: the address itself stands in the message that carried it.
CREATE TABLE "share_link" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"token_hash" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"customer_id" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"opened_at" timestamp with time zone
);
CREATE UNIQUE INDEX "share_link_token_hash_key" ON "share_link" ("token_hash");
CREATE INDEX "share_link_tenant_subject_idx" ON "share_link" ("tenant_id", "subject_kind", "subject_id");
SELECT arm_company_table('share_link');
SELECT link_company_rows('share_link', 'created_by', 'membership');

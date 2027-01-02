-- Customers with their houses and meters, the leads on their boards, what was said, the yes and the stop,
-- papers, areas, own fields, the import of old lists, and the questions that people ask about their data.

CREATE TABLE "customer" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	-- Empty once the person's data was cleared: the row stays for the sums.
	"name" text NOT NULL,
	"type" text,
	"phone" text,
	"phone2" text,
	"email" text,
	"language" text,
	-- The name as each paper writes it, by the kind of the paper.
	"paper_names" jsonb NOT NULL,
	"is_account_linked" boolean,
	"informed_at" timestamp with time zone,
	"informed_way" text,
	"cleared_at" timestamp with time zone,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone
);
CREATE INDEX "customer_tenant_name_idx" ON "customer" ("tenant_id", "name", "id");
CREATE INDEX "customer_tenant_phone_idx" ON "customer" ("tenant_id", "phone") WHERE "phone" IS NOT NULL;
CREATE INDEX "customer_tenant_phone2_idx" ON "customer" ("tenant_id", "phone2") WHERE "phone2" IS NOT NULL;
CREATE INDEX "customer_tenant_email_idx" ON "customer" ("tenant_id", "email") WHERE "email" IS NOT NULL;
SELECT arm_company_table('customer');
SELECT link_company_rows('customer', 'updated_by', 'membership');

CREATE TABLE "customer_contact" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"role" text,
	"phone" text,
	"email" text,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE INDEX "customer_contact_tenant_customer_idx" ON "customer_contact" ("tenant_id", "customer_id", "created_at");
CREATE INDEX "customer_contact_tenant_phone_idx" ON "customer_contact" ("tenant_id", "phone") WHERE "phone" IS NOT NULL;
SELECT arm_company_table('customer_contact');
SELECT link_company_rows('customer_contact', 'customer_id', 'customer');
SELECT link_company_rows('customer_contact', 'updated_by', 'membership');

CREATE TABLE "site" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	-- The parts of the market's address form, by their names.
	"address" jsonb NOT NULL,
	-- The address without what people type differently: two rows with one key are one house.
	"address_key" text,
	"latitude" double precision,
	"longitude" double precision,
	"pin_kind" text,
	"roof_type" text,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	CONSTRAINT "site_pin_whole" CHECK (("latitude" IS NULL) = ("longitude" IS NULL) AND ("latitude" IS NULL) = ("pin_kind" IS NULL))
);
CREATE INDEX "site_tenant_customer_idx" ON "site" ("tenant_id", "customer_id", "created_at");
CREATE INDEX "site_tenant_address_key_idx" ON "site" ("tenant_id", "address_key") WHERE "address_key" IS NOT NULL;
SELECT arm_company_table('site');
SELECT link_company_rows('site', 'customer_id', 'customer');
SELECT link_company_rows('site', 'updated_by', 'membership');

-- A meter of a house and what it counts.
CREATE TABLE "connection" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"site_id" uuid NOT NULL,
	"is_main" boolean NOT NULL,
	"grid_company" text,
	"account_number" text,
	"meter_number" text,
	"tariff" text,
	"phases" integer,
	"load_kw" double precision,
	"use_kind" text NOT NULL,
	"use_amount" double precision,
	"use_months" jsonb,
	"bill_amount" bigint,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE INDEX "connection_tenant_site_idx" ON "connection" ("tenant_id", "site_id", "created_at");
CREATE INDEX "connection_tenant_account_idx" ON "connection" ("tenant_id", "account_number") WHERE "account_number" IS NOT NULL;
CREATE UNIQUE INDEX "connection_main_key" ON "connection" ("tenant_id", "site_id") WHERE "is_main";
SELECT arm_company_table('connection');
SELECT link_company_rows('connection', 'site_id', 'site');
SELECT link_company_rows('connection', 'updated_by', 'membership');

CREATE TABLE "lead_board" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	-- One of ours, whose name is a word until the company writes its own.
	"key" text,
	"name" text,
	"types" text[] NOT NULL,
	-- It takes every lead that no other board takes.
	"is_rest" boolean NOT NULL,
	"position" integer NOT NULL,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "lead_board_has_name" CHECK ("key" IS NOT NULL OR "name" IS NOT NULL)
);
CREATE INDEX "lead_board_tenant_idx" ON "lead_board" ("tenant_id", "position", "id");
CREATE UNIQUE INDEX "lead_board_tenant_key" ON "lead_board" ("tenant_id", "key") WHERE "key" IS NOT NULL;
CREATE UNIQUE INDEX "lead_board_rest_key" ON "lead_board" ("tenant_id") WHERE "is_rest";
SELECT arm_company_table('lead_board');
SELECT link_company_rows('lead_board', 'updated_by', 'membership');

CREATE TABLE "lead_stage" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"board_id" uuid NOT NULL,
	-- What the moves by themselves and the reports go by. None on a stage that the company added.
	"meaning" text,
	"phase" text NOT NULL,
	"name" text,
	"tone" text NOT NULL,
	"usual_days" integer,
	"position" integer NOT NULL,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "lead_stage_has_name" CHECK ("meaning" IS NOT NULL OR "name" IS NOT NULL)
);
CREATE INDEX "lead_stage_tenant_board_idx" ON "lead_stage" ("tenant_id", "board_id", "position");
CREATE UNIQUE INDEX "lead_stage_meaning_key" ON "lead_stage" ("tenant_id", "board_id", "meaning") WHERE "meaning" IS NOT NULL;
SELECT arm_company_table('lead_stage');
SELECT link_company_rows('lead_stage', 'board_id', 'lead_board');
SELECT link_company_rows('lead_stage', 'updated_by', 'membership');

-- Where leads come from and why they are lost: ours, the market's and the company's own in one list.
CREATE TABLE "lead_choice" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"list" text NOT NULL,
	"key" text NOT NULL,
	"name" text,
	"is_off" boolean NOT NULL,
	"position" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE UNIQUE INDEX "lead_choice_tenant_key" ON "lead_choice" ("tenant_id", "list", "key");
SELECT arm_company_table('lead_choice');
SELECT link_company_rows('lead_choice', 'updated_by', 'membership');

-- What a company paid for a source in a month.
CREATE TABLE "lead_source_cost" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"source" text NOT NULL,
	"month" date NOT NULL,
	"amount" bigint NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE UNIQUE INDEX "lead_source_cost_tenant_key" ON "lead_source_cost" ("tenant_id", "source", "month");
SELECT arm_company_table('lead_source_cost');
SELECT link_company_rows('lead_source_cost', 'updated_by', 'membership');

CREATE TABLE "lead_rules" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"gives_out" boolean NOT NULL,
	"member_ids" uuid[] NOT NULL,
	"last_given_to" uuid,
	"answer_minutes" integer NOT NULL,
	"follow_up_days" integer,
	"work_from" text NOT NULL,
	"work_to" text NOT NULL,
	"work_days" integer[] NOT NULL,
	"language" text,
	"keep_months" integer,
	"cleared_warned_on" date,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
SELECT arm_company_table('lead_rules');
SELECT link_company_rows('lead_rules', 'last_given_to', 'membership');
SELECT link_company_rows('lead_rules', 'updated_by', 'membership');

CREATE TABLE "own_field" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"options" text[] NOT NULL,
	"position" integer NOT NULL,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone
);
CREATE INDEX "own_field_tenant_idx" ON "own_field" ("tenant_id", "subject", "position");
SELECT arm_company_table('own_field');
SELECT link_company_rows('own_field', 'updated_by', 'membership');

CREATE TABLE "territory" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"places" jsonb NOT NULL,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE INDEX "territory_tenant_idx" ON "territory" ("tenant_id", "name", "id");
SELECT arm_company_table('territory');
SELECT link_company_rows('territory', 'updated_by', 'membership');

CREATE TABLE "territory_member" (
	"tenant_id" uuid NOT NULL,
	"territory_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	PRIMARY KEY ("tenant_id", "territory_id", "member_id")
);
SELECT arm_company_table('territory_member');
SELECT link_company_rows('territory_member', 'territory_id', 'territory');
SELECT link_company_rows('territory_member', 'member_id', 'membership');

CREATE TABLE "lead_import" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"file_id" uuid,
	"file_name" text NOT NULL,
	"state" text NOT NULL,
	"problem" text,
	"headings" jsonb NOT NULL,
	"targets" jsonb NOT NULL,
	"meanings" jsonb NOT NULL,
	"dial_code" text NOT NULL,
	"choice" text NOT NULL,
	"counts" jsonb NOT NULL,
	"made_by" uuid NOT NULL,
	"made_at" timestamp with time zone NOT NULL,
	"saved_at" timestamp with time zone,
	"undone_at" timestamp with time zone,
	"version" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
CREATE INDEX "lead_import_tenant_idx" ON "lead_import" ("tenant_id", "made_at" DESC NULLS LAST);
SELECT arm_company_table('lead_import');
SELECT link_company_rows('lead_import', 'made_by', 'membership');

-- The rows of a sheet while somebody looks at them, and for a day after, so that it can be taken back.
CREATE TABLE "lead_import_row" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"import_id" uuid NOT NULL,
	"row_number" integer NOT NULL,
	"cells" jsonb NOT NULL,
	"result" text,
	"reasons" jsonb NOT NULL,
	"lead_id" uuid,
	"is_new" boolean NOT NULL
);
CREATE UNIQUE INDEX "lead_import_row_tenant_key" ON "lead_import_row" ("tenant_id", "import_id", "row_number");
SELECT arm_company_table('lead_import_row');
SELECT link_company_rows('lead_import_row', 'import_id', 'lead_import');

CREATE TABLE "lead" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"site_id" uuid NOT NULL,
	"board_id" uuid NOT NULL,
	"stage_id" uuid NOT NULL,
	"outcome" text NOT NULL,
	"stage_since" timestamp with time zone NOT NULL,
	-- The moves that came by themselves already: none comes twice, so a person can move the lead back.
	"moves_done" text[] NOT NULL,
	"owner_id" uuid,
	"designer_id" uuid,
	"partner_id" uuid,
	"source" text NOT NULL,
	"pays" text,
	"lender" text,
	"value_amount" bigint,
	"size_kwp" double precision,
	"lost_reason" text,
	"lost_note" text,
	"closed_at" timestamp with time zone,
	"own" jsonb NOT NULL,
	"arrived_at" timestamp with time zone NOT NULL,
	"asked_again_at" timestamp with time zone,
	"answer_due_at" timestamp with time zone,
	"late_told_at" timestamp with time zone,
	"tried_at" timestamp with time zone,
	"reached_at" timestamp with time zone,
	"last_talk_at" timestamp with time zone,
	"import_id" uuid,
	"merged_into" uuid,
	"creation_key" uuid,
	"creation_fingerprint" text,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone
);
CREATE UNIQUE INDEX "lead_tenant_creation_key" ON "lead" ("tenant_id", "creation_key") WHERE "creation_key" IS NOT NULL;
CREATE INDEX "lead_tenant_arrived_idx" ON "lead" ("tenant_id", "arrived_at" DESC NULLS LAST, "id" DESC NULLS LAST);
CREATE INDEX "lead_tenant_stage_idx" ON "lead" ("tenant_id", "stage_id", "arrived_at" DESC NULLS LAST);
CREATE INDEX "lead_tenant_owner_idx" ON "lead" ("tenant_id", "owner_id", "arrived_at" DESC NULLS LAST);
CREATE INDEX "lead_tenant_designer_idx" ON "lead" ("tenant_id", "designer_id") WHERE "designer_id" IS NOT NULL;
CREATE INDEX "lead_tenant_partner_idx" ON "lead" ("tenant_id", "partner_id") WHERE "partner_id" IS NOT NULL;
CREATE INDEX "lead_tenant_customer_idx" ON "lead" ("tenant_id", "customer_id", "arrived_at" DESC NULLS LAST);
CREATE INDEX "lead_tenant_import_idx" ON "lead" ("tenant_id", "import_id") WHERE "import_id" IS NOT NULL;
CREATE INDEX "lead_answer_due_idx" ON "lead" ("answer_due_at") WHERE "tried_at" IS NULL AND "late_told_at" IS NULL AND "answer_due_at" IS NOT NULL AND "archived_at" IS NULL;
SELECT arm_company_table('lead');
SELECT link_company_rows('lead', 'customer_id', 'customer');
SELECT link_company_rows('lead', 'site_id', 'site');
SELECT link_company_rows('lead', 'board_id', 'lead_board');
SELECT link_company_rows('lead', 'stage_id', 'lead_stage');
SELECT link_company_rows('lead', 'owner_id', 'membership');
SELECT link_company_rows('lead', 'designer_id', 'membership');
SELECT link_company_rows('lead', 'partner_id', 'membership');
SELECT link_company_rows('lead', 'import_id', 'lead_import');
SELECT link_company_rows('lead', 'merged_into', 'lead');
SELECT link_company_rows('lead', 'updated_by', 'membership');

-- A call, a visit or a message, as the person who did it writes it down.
CREATE TABLE "talk" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"lead_id" uuid,
	"kind" text NOT NULL,
	"channel" text,
	"result" text NOT NULL,
	"note" text,
	"at" timestamp with time zone NOT NULL,
	"done_by" uuid,
	"creation_key" uuid,
	"creation_fingerprint" text,
	"created_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone
);
CREATE UNIQUE INDEX "talk_tenant_creation_key" ON "talk" ("tenant_id", "creation_key") WHERE "creation_key" IS NOT NULL;
CREATE INDEX "talk_tenant_lead_idx" ON "talk" ("tenant_id", "lead_id", "at" DESC NULLS LAST);
CREATE INDEX "talk_tenant_customer_idx" ON "talk" ("tenant_id", "customer_id", "at" DESC NULLS LAST);
SELECT arm_company_table('talk');
SELECT link_company_rows('talk', 'customer_id', 'customer');
SELECT link_company_rows('talk', 'lead_id', 'lead');
SELECT link_company_rows('talk', 'done_by', 'membership');

-- A word of the team about any record. Never shown to a customer or a partner.
CREATE TABLE "note" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"customer_id" uuid,
	"lead_id" uuid,
	"project_id" uuid,
	"text" text NOT NULL,
	"mentions" uuid[] NOT NULL,
	"written_by" uuid,
	"creation_key" uuid,
	"creation_fingerprint" text,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid,
	"archived_at" timestamp with time zone
);
CREATE UNIQUE INDEX "note_tenant_creation_key" ON "note" ("tenant_id", "creation_key") WHERE "creation_key" IS NOT NULL;
CREATE INDEX "note_tenant_subject_idx" ON "note" ("tenant_id", "subject_kind", "subject_id", "created_at" DESC NULLS LAST);
CREATE INDEX "note_tenant_customer_idx" ON "note" ("tenant_id", "customer_id", "created_at" DESC NULLS LAST) WHERE "customer_id" IS NOT NULL;
SELECT arm_company_table('note');
SELECT link_company_rows('note', 'customer_id', 'customer');
SELECT link_company_rows('note', 'lead_id', 'lead');
SELECT link_company_rows('note', 'written_by', 'membership');
SELECT link_company_rows('note', 'updated_by', 'membership');

-- Each yes and each stop of a person. The newest one counts. Nothing is ever changed here, and it stays when
-- the person's data goes: it is the proof, and the list of those who want no more word.
CREATE TABLE "consent" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"channel" text NOT NULL,
	"purpose" text NOT NULL,
	"state" text NOT NULL,
	"way" text NOT NULL,
	-- The number or the address that it was said for.
	"contact" text,
	"words" text,
	"file_id" uuid,
	"at" timestamp with time zone NOT NULL,
	"written_by" uuid,
	"created_at" timestamp with time zone NOT NULL
);
CREATE INDEX "consent_tenant_customer_idx" ON "consent" ("tenant_id", "customer_id", "at" DESC NULLS LAST, "id" DESC NULLS LAST);
CREATE INDEX "consent_tenant_contact_idx" ON "consent" ("tenant_id", "contact", "at" DESC NULLS LAST) WHERE "contact" IS NOT NULL;
SELECT arm_ledger_table('consent');
SELECT link_company_rows('consent', 'customer_id', 'customer');
SELECT link_company_rows('consent', 'written_by', 'membership');

CREATE TABLE "customer_paper" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"type" text NOT NULL,
	"name" text,
	"asked_at" timestamp with time zone,
	"asked_by" uuid,
	"asked_way" text,
	"received_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"checked_by" uuid,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE UNIQUE INDEX "customer_paper_type_key" ON "customer_paper" ("tenant_id", "customer_id", "type") WHERE "type" <> 'other';
CREATE INDEX "customer_paper_tenant_customer_idx" ON "customer_paper" ("tenant_id", "customer_id", "created_at");
SELECT arm_company_table('customer_paper');
SELECT link_company_rows('customer_paper', 'customer_id', 'customer');
SELECT link_company_rows('customer_paper', 'asked_by', 'membership');
SELECT link_company_rows('customer_paper', 'checked_by', 'membership');
SELECT link_company_rows('customer_paper', 'updated_by', 'membership');

-- A person asks what we have about them, or wants it changed or gone. The days come from the market's law.
CREATE TABLE "data_request" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"way" text NOT NULL,
	"asked_on" date NOT NULL,
	"confirm_by" date,
	"confirmed_at" timestamp with time zone,
	"answer_by" date,
	"answered_at" timestamp with time zone,
	"answered_by" uuid,
	"answer" text,
	"reminded_on" date,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"updated_by" uuid
);
CREATE INDEX "data_request_tenant_customer_idx" ON "data_request" ("tenant_id", "customer_id");
CREATE INDEX "data_request_tenant_open_idx" ON "data_request" ("tenant_id", "answer_by") WHERE "answered_at" IS NULL;
SELECT arm_company_table('data_request');
SELECT link_company_rows('data_request', 'customer_id', 'customer');
SELECT link_company_rows('data_request', 'answered_by', 'membership');
SELECT link_company_rows('data_request', 'updated_by', 'membership');

-- The next word with a customer and the day of the visit are to-dos of a kind, one open of each for a lead.
ALTER TABLE "task" ADD COLUMN "kind" text NOT NULL DEFAULT 'todo';
CREATE UNIQUE INDEX "task_tenant_lead_kind_key" ON "task" ("tenant_id", "lead_id", "kind") WHERE "kind" <> 'todo' AND "done_at" IS NULL AND "archived_at" IS NULL;
CREATE INDEX "task_tenant_lead_idx" ON "task" ("tenant_id", "lead_id", "due_on") WHERE "lead_id" IS NOT NULL;
CREATE INDEX "task_tenant_customer_idx" ON "task" ("tenant_id", "customer_id", "due_on") WHERE "customer_id" IS NOT NULL;
SELECT link_company_rows('task', 'customer_id', 'customer');
SELECT link_company_rows('task', 'lead_id', 'lead');

SELECT link_company_rows('share_link', 'customer_id', 'customer');

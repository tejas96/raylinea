-- The code that an owner keeps on paper: it opens the login once, when the password is lost and no mail
-- goes out. One row for a person, deleted when it is used. Only the admin path reads it.
CREATE TABLE "recovery_code" (
	"person_id" uuid PRIMARY KEY NOT NULL REFERENCES "person" ("id"),
	"code_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);

-- What people write to whoever runs the product, and the answer.
CREATE TABLE "support_message" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"page" text,
	"language" text NOT NULL,
	"text" text NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"answer" text,
	"answered_at" timestamp with time zone
);
CREATE INDEX "support_message_tenant_member_idx" ON "support_message" ("tenant_id", "member_id", "sent_at");
CREATE INDEX "support_message_open_idx" ON "support_message" ("sent_at") WHERE "answered_at" IS NULL;
SELECT arm_company_table('support_message');
SELECT link_company_rows('support_message', 'member_id', 'membership');

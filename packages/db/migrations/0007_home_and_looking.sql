-- What a person put away on the first page, and where else than in the bell a notice reaches them.
ALTER TABLE "membership" ADD COLUMN "put_away" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "membership" ADD COLUMN "browser_notices" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "membership" ADD COLUMN "mail_notices" text[] NOT NULL DEFAULT '{}';

-- A look at the app as a teammate or as a role sees it. Nothing can be written meanwhile.
ALTER TABLE "session" ADD COLUMN "looking_role_id" uuid REFERENCES "role" ("id") ON DELETE SET NULL;
ALTER TABLE "session" ADD COLUMN "is_looking" boolean NOT NULL DEFAULT false;

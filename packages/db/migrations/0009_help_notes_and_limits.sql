-- A password made with the help of one company opens that company alone. In each other one the place waits
-- until somebody there lets the person in again, or the person proves the login by a mail to an address
-- that nobody changed since.
ALTER TABLE "membership" ADD COLUMN "closed_at" timestamp with time zone;
ALTER TABLE "password_reset" ADD COLUMN "made_in" uuid;
ALTER TABLE "person" ADD COLUMN "login_changed_at" timestamp with time zone;

-- What a role is for, in the company's own words, and the roles whose people it may give work
-- to. NULL is everybody, and an empty list nobody else.
ALTER TABLE "role" ADD COLUMN "note" text;
ALTER TABLE "role" ADD COLUMN "gives_to" uuid[];

-- The region that the edge in front of the api reads from the address. Empty where no edge does.
ALTER TABLE "session" ADD COLUMN "region" text;

-- Since when the right to work as a teammate is gone. Until the person goes on as themselves nothing is
-- written, or it would stand under a name that they did not mean.
ALTER TABLE "session" ADD COLUMN "acting_ended_at" timestamp with time zone;

-- Giving work to others starts with the owner, the admin and the project manager. A ready role that nobody
-- ever changed follows; one that a company set stays as it is.
UPDATE "role" SET "rights" = array_remove("rights", 'task.give')
WHERE "is_ready" AND "version" = 1 AND "preset" IN ('sales', 'designer', 'accounts');

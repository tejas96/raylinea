-- A password that an owner or an admin chose for somebody. It opens the door once, to choose their own.
ALTER TABLE "person" ADD COLUMN "temporary_password_by" uuid;

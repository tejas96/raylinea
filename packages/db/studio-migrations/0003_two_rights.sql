-- 0003 · in the studio a person is an editor or a viewer, and a product can move a site.
--
-- `person_card.access` says all that a person may do, so the table of Raylinea's roles and its type
-- go. They never held a row here. `tenant_membership.roles_set_by_user_id` stays and is always null:
-- the table's definition is shared with the product's database.
DROP TABLE "membership_role";--> statement-breakpoint
DROP TYPE "public"."role_preset";--> statement-breakpoint
-- A place that the product moved after a roof was drawn. It waits here until a person answers.
ALTER TABLE "deal_card" ADD COLUMN "moved_latitude" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "deal_card" ADD COLUMN "moved_longitude" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_moved_whole" CHECK (("deal_card"."moved_latitude" is null) = ("deal_card"."moved_longitude" is null));--> statement-breakpoint
ALTER TABLE "deal_card" ADD CONSTRAINT "deal_card_moved_on_globe" CHECK ("deal_card"."moved_latitude" between -90 and 90 and "deal_card"."moved_longitude" between -180 and 180);

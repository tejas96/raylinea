-- 0087 · the house in 3D for the customer.
--
-- Two more files that a version of a design keeps of its house: the 3D model, zipped, and the picture of the ground it
-- stands on. `proposal.house_3d`: the customer may turn it, until a person switches it off.
--
-- Additive: two values, a type of file, and a column with a default. An older release asks for the pictures it knows by
-- their names, so it passes over the new two, and it writes neither. A proposal of before has no such files and shows none.
ALTER TYPE "public"."house_picture" ADD VALUE 'model';--> statement-breakpoint
ALTER TYPE "public"."house_picture" ADD VALUE 'ground';--> statement-breakpoint
ALTER TABLE "proposal" ADD COLUMN "house_3d" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "file" DROP CONSTRAINT "file_content_type_known";--> statement-breakpoint
ALTER TABLE "file" ADD CONSTRAINT "file_content_type_known" CHECK ("file"."content_type" in ('image/png', 'image/jpeg', 'image/webp', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf', 'application/json', 'image/vnd.dwg', 'image/vnd.dxf', 'application/gzip'));

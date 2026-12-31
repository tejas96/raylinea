-- 0092 · a design as files for other programs.
--
-- Four more types of a file that the platform makes: the 3D of a design as glTF and as COLLADA, its steel for STAAD.Pro,
-- and all of them in one ZIP.
--
-- Additive: an older release writes none of the four. It reads one only where a person asks for it, and it has no such ask.
ALTER TABLE "file" DROP CONSTRAINT "file_content_type_known";--> statement-breakpoint
ALTER TABLE "file" ADD CONSTRAINT "file_content_type_known" CHECK ("file"."content_type" in ('image/png', 'image/jpeg', 'image/webp', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf', 'application/json', 'image/vnd.dwg', 'image/vnd.dxf', 'application/gzip', 'model/gltf-binary', 'model/vnd.collada+xml', 'application/x-staad', 'application/zip'));

-- 0084 · the design a proposal stands on.
--
-- `design_version_id`: the version of the design it is of. `design`: what the proposal took from it, as one
-- value. A proposal made with no design holds neither.
--
-- Additive: two columns that may be empty. An older release neither reads nor writes them, and its rows pass.
ALTER TABLE "proposal" ADD COLUMN "design_version_id" uuid;--> statement-breakpoint
ALTER TABLE "proposal" ADD COLUMN "design" jsonb;--> statement-breakpoint
ALTER TABLE "proposal" ADD CONSTRAINT "proposal_design_version_id_design_version_id_fk" FOREIGN KEY ("design_version_id") REFERENCES "public"."design_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "proposal_tenant_design_version_idx" ON "proposal" USING btree ("tenant_id","design_version_id") WHERE "proposal"."design_version_id" is not null;--> statement-breakpoint
ALTER TABLE "proposal" ADD CONSTRAINT "proposal_design_is_whole" CHECK (("proposal"."design_version_id" is null) = ("proposal"."design" is null) and ("proposal"."design" is null or jsonb_typeof("proposal"."design") = 'object'));

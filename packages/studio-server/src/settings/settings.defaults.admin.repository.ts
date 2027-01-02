import {
  brandingSettings,
  type DbTransaction,
  proposalTemplateSettings,
  timelineTemplate,
  trancheTemplate,
  trancheTemplateLine,
} from '@raylinea/db/studio';
import type {
  StoredProposalTemplate,
  TimelinePhase,
  TrancheTemplateContent,
} from '@raylinea/domain';
import { and, eq, inArray } from 'drizzle-orm';
import { trancheTemplatesOf } from './settings.tranche-reads.repository';
import { writeLines } from './settings.tranches.repository';

/*
 * The settings of a company whose product sends them. A card comes before its person is known, so these
 * run inside the card's own admin transaction, name the company in every statement, and say of nobody
 * that they saved it.
 */

/** What every new proposal of a company starts with, whole: `null` is the platform's own. */
export interface ProposalDefaultsToWrite {
  readonly template: StoredProposalTemplate;
  readonly phases: readonly TimelinePhase[] | null;
  /** The first is the one that a new proposal starts with. */
  readonly plans: readonly TrancheTemplateContent[];
  /** The plans are the company's own, and not the platform's standard ones. */
  readonly ownPlans: boolean;
}

/** The colour alone: the letterhead is what a person wrote, and a product sends none. */
export async function writeBrandColour(
  tx: DbTransaction,
  tenantId: string,
  brandColour: string | null,
  now: Date,
): Promise<void> {
  const values = { brandColour, updatedAt: now, updatedBy: null };
  await tx
    .insert(brandingSettings)
    .values({ tenantId, ...values })
    .onConflictDoUpdate({ target: brandingSettings.tenantId, set: values });
}

export async function writeProposalDefaults(
  tx: DbTransaction,
  tenantId: string,
  { template, phases, plans, ownPlans }: ProposalDefaultsToWrite,
  now: Date,
): Promise<void> {
  const saved = { updatedAt: now, updatedBy: null };
  const proposal = {
    cover: template.cover,
    sectionsIncluded: [...template.sectionsIncluded],
    defaultTerms: template.defaultTerms,
    coverPicture: template.coverPicture ?? null,
    ...saved,
  };
  await tx
    .insert(proposalTemplateSettings)
    .values({ tenantId, ...proposal })
    .onConflictDoUpdate({ target: proposalTemplateSettings.tenantId, set: proposal });
  const timeline = { phases: phases === null ? null : [...phases], ...saved };
  await tx
    .insert(timelineTemplate)
    .values({ tenantId, ...timeline })
    .onConflictDoUpdate({ target: timelineTemplate.tenantId, set: timeline });
  await writePlans(tx, tenantId, plans, ownPlans ? now : null, now);
}

/**
 * The named plans as the product has them now. A plan keeps its row by its name, because an open draft
 * names the plan it follows by id. One that is not named any more is archived, never deleted.
 */
async function writePlans(
  tx: DbTransaction,
  tenantId: string,
  plans: readonly TrancheTemplateContent[],
  changedAt: Date | null,
  now: Date,
): Promise<void> {
  const stored = await trancheTemplatesOf(tx, tenantId);
  // All step down first, the archived ones too: the key that allows one default counts them.
  await tx
    .update(trancheTemplate)
    .set({ isDefault: false })
    .where(and(eq(trancheTemplate.tenantId, tenantId), eq(trancheTemplate.isDefault, true)));
  const kept = new Set<string>();
  for (const [position, plan] of plans.entries()) {
    const held = stored.find(({ name }) => name === plan.name);
    const values = {
      isDefault: position === 0,
      archived: false,
      archivedAt: null,
      changedAt,
      changedBy: null,
    };
    if (held === undefined) {
      const [made] = await tx
        .insert(trancheTemplate)
        .values({ tenantId, name: plan.name, createdAt: now, ...values })
        .returning({ id: trancheTemplate.id });
      if (made === undefined) throw new Error('tranche_template insert returned no row');
      await writeLines(tx, tenantId, made.id, plan);
      continue;
    }
    kept.add(held.id);
    await tx
      .update(trancheTemplate)
      .set(values)
      .where(and(eq(trancheTemplate.tenantId, tenantId), eq(trancheTemplate.id, held.id)));
    await tx
      .delete(trancheTemplateLine)
      .where(
        and(
          eq(trancheTemplateLine.tenantId, tenantId),
          eq(trancheTemplateLine.trancheTemplateId, held.id),
        ),
      );
    await writeLines(tx, tenantId, held.id, plan);
  }
  const gone = stored.filter(({ id, archived }) => !archived && !kept.has(id)).map(({ id }) => id);
  if (gone.length === 0) return;
  await tx
    .update(trancheTemplate)
    .set({ archived: true, archivedAt: now })
    .where(and(eq(trancheTemplate.tenantId, tenantId), inArray(trancheTemplate.id, gone)));
}

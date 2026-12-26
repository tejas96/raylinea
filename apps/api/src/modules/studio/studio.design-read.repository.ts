import { type DbTransaction, design } from '@raylinea/db';
import { designScopeOf } from '@raylinea/domain';
import { and, eq, type SQL } from 'drizzle-orm';
import { type LeadReader, leadScopeWhere } from '../crm/crm.public';

/**
 * Whether a design is the reader's to READ, by its lead (`designScopeOf`); a query applying it joins `lead`.
 * A change of the design never asks it: that locks the lead, which is narrower. A rate typed in its BOM does
 * ask it: who prices may not reach the lead.
 */
export function designReadWhere(reader: Pick<LeadReader, 'roles' | 'actorId'>): SQL {
  return leadScopeWhere(designScopeOf(reader.roles), reader.actorId);
}

/** The lead a design hangs on, in this company; `null` when there is no such design. */
export async function leadIdOfDesign(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<string | null> {
  const [found] = await tx
    .select({ leadId: design.leadId })
    .from(design)
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId)));
  return found?.leadId ?? null;
}

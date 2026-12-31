import { type DbTransaction, design, designSignAsk } from '@raylinea/db';
import { type Capability, designScopeOf, holdsOutright } from '@raylinea/domain';
import { and, eq, or, type SQL, sql } from 'drizzle-orm';
import { type LeadReader, leadScopeWhere, lockLeadOfCompany } from '../crm/crm.public';

/** The right to sign a design, to send it back and to take a sign back. */
export const SIGN = 'studio.approve_designs' as const satisfies Capability;

/**
 * Whether a design is the reader's to READ: by its lead (`designScopeOf`), or because someone asked them to sign
 * it, for as long as their role may. A query applying it joins `lead`. A change of the design never asks it: that
 * locks the lead, which is narrower. A rate typed in its BOM does ask it: who prices may not reach the lead.
 */
export function designReadWhere(reader: Pick<LeadReader, 'roles' | 'actorId'>): SQL {
  const byLead = leadScopeWhere(designScopeOf(reader.roles), reader.actorId);
  if (!holdsOutright(reader.roles, SIGN)) return byLead;
  const asked = sql`exists (
    select 1 from ${designSignAsk}
    where ${designSignAsk.tenantId} = ${design.tenantId}
      and ${designSignAsk.designId} = ${design.id}
      and ${designSignAsk.askedUserId} = ${reader.actorId}
  )`;
  return or(byLead, asked) ?? byLead;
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

/** The lead's lock, as every write of a design takes it: nothing comes between. `false`: the design is not there. */
export async function lockedDesign(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<boolean> {
  const leadId = await leadIdOfDesign(tx, tenantId, designId);
  return leadId !== null && (await lockLeadOfCompany(tx, tenantId, leadId)) !== null;
}

import { type DbTransaction, design, designSignAsk } from '@raylinea/db/studio';
import { type Capability, mayFully } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import { and, eq, or, type SQL, sql } from 'drizzle-orm';
import { dealHost, dealInReach } from '../deal/deal.public';

/** The right to sign a design, to send it back and to take a sign back. */
export const SIGN = 'studio.approve_designs' as const satisfies Capability;

/**
 * Whether a design is the reader's to READ: by its deal (`rights.designs`), or because someone asked them to sign
 * it, for as long as they may sign. A query applying it joins `dealRows()`. A change of the design never asks it: that
 * locks the deal, which is narrower. A rate typed in its BOM does ask it: who prices may not reach the deal.
 */
export function designReadWhere(reader: Pick<Reader, 'rights' | 'actorId'>): SQL {
  const byDeal = dealInReach(reader.rights.designs, reader.actorId);
  if (!mayFully(reader.rights, SIGN)) return byDeal;
  const asked = sql`exists (
    select 1 from ${designSignAsk}
    where ${designSignAsk.tenantId} = ${design.tenantId}
      and ${designSignAsk.designId} = ${design.id}
      and ${designSignAsk.askedUserId} = ${reader.actorId}
  )`;
  return or(byDeal, asked) ?? byDeal;
}

/** The deal a design hangs on, in this company; `null` when there is no such design. */
export async function dealIdOfDesign(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<string | null> {
  const [found] = await tx
    .select({ dealId: design.dealId })
    .from(design)
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId)));
  return found?.dealId ?? null;
}

/** The deal's lock, as every write of a design takes it: nothing comes between. `false`: the design is not there. */
export async function lockedDesign(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<boolean> {
  const dealId = await dealIdOfDesign(tx, tenantId, designId);
  return dealId !== null && (await dealHost().holdOfCompany(tx, tenantId, dealId)) !== null;
}

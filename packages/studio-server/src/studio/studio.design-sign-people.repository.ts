import type { MemberRef } from '@raylinea/contracts';
import { type DbTransaction, design, designDocument } from '@raylinea/db/studio';
import { activeMembersHolding, activeOwnersOf } from '@raylinea/server/db/members.repository';
import { and, eq } from 'drizzle-orm';
import { deal, dealRows, itsDeal, memberWhoMay } from '../deal/deal.public';
import { SIGN } from './studio.design-read.repository';

const DESIGN = 'studio.create_edit_designs' as const;

/** Who may sign the company's designs beside the person who reads: the people an ask can go to. */
export async function signersIn(
  tx: DbTransaction,
  tenantId: string,
  readerId: string,
): Promise<MemberRef[]> {
  const members = await activeMembersHolding(tx, tenantId, SIGN);
  return members.filter(({ userId }) => userId !== readerId);
}

/**
 * Who can put a design right, the likeliest first: who asked for the sign, who saved it last, who made it, whose
 * deal it is, then the company's owners. Each is active, may change designs and reaches this one's deal: a design
 * is never sent back to a person who cannot open it.
 */
export async function fixersIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  { readerId, askedBy }: { readonly readerId: string; readonly askedBy: string | null },
): Promise<MemberRef[]> {
  const [of] = await tx
    .select({
      dealId: design.dealId,
      savedBy: designDocument.savedBy,
      createdBy: design.createdBy,
      ownerId: deal.ownerUserId,
    })
    .from(design)
    .innerJoin(dealRows(), itsDeal(design))
    .leftJoin(
      designDocument,
      and(eq(designDocument.designId, design.id), eq(designDocument.tenantId, design.tenantId)),
    )
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId)));
  if (of === undefined) return [];
  const owners = await activeOwnersOf(tx, tenantId);
  const likely = [askedBy, of.savedBy, of.createdBy, of.ownerId, ...owners.map((o) => o.userId)];
  const fixers: MemberRef[] = [];
  for (const userId of new Set(likely)) {
    if (userId === null || userId === readerId) continue;
    const member = await memberWhoMay(tx, tenantId, of.dealId, userId, DESIGN);
    if (member !== null) fixers.push(member);
  }
  return fixers;
}

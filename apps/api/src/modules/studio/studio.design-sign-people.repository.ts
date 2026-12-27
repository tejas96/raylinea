import type { MemberRef } from '@raylinea/contracts';
import { type DbTransaction, design, designDocument, lead } from '@raylinea/db';
import { can } from '@raylinea/domain';
import { and, eq } from 'drizzle-orm';
import {
  activeMemberOf,
  activeMembersHolding,
  leadReadableBy,
  memberRefOf,
} from '../crm/crm.public';
import { activeOwnersOf } from '../notification/notification.public';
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
 * lead it is, then the company's owners. Each is active, may change designs and reaches this one's lead: a design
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
      leadId: design.leadId,
      savedBy: designDocument.savedBy,
      createdBy: design.createdBy,
      ownerId: lead.ownerUserId,
    })
    .from(design)
    .innerJoin(lead, and(eq(lead.id, design.leadId), eq(lead.tenantId, design.tenantId)))
    .leftJoin(
      designDocument,
      and(eq(designDocument.designId, design.id), eq(designDocument.tenantId, design.tenantId)),
    )
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId)));
  if (of === undefined) return [];
  const owners = await activeOwnersOf(tx, tenantId);
  const likely = [askedBy, of.savedBy, of.createdBy, of.ownerId, ...owners.map((o) => o.userId)];
  const inReach = leadReadableBy(tx, tenantId, of.leadId);
  const fixers: MemberRef[] = [];
  for (const userId of new Set(likely)) {
    if (userId === null || userId === readerId) continue;
    const member = await activeMemberOf(tx, tenantId, userId);
    if (member === null || !can(member.roles, DESIGN)) continue;
    // The language is a notice's, and no part of what a person reaches.
    if (!(await inReach({ userId, roles: member.roles, language: 'en' }))) continue;
    const named = memberRefOf(userId, member.name ?? member.phoneE164);
    if (named !== null) fixers.push(named);
  }
  return fixers;
}

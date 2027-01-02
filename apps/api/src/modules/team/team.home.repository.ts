import { invitation, membership } from '@raylinea/db';
import { and, asc, eq } from 'drizzle-orm';
import { type Actor, ownIdOf } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { isOpen } from './invitation.repository';

/** Somebody besides the one who made the company is here, or was asked. */
export async function hasCompany(tx: CompanyTx, { companyId }: Actor): Promise<boolean> {
  const [people, invites] = await Promise.all([
    tx.$count(membership, eq(membership.tenantId, companyId)),
    tx.$count(invitation, eq(invitation.tenantId, companyId)),
  ]);
  return people + invites > 1;
}

/** The open invites that a person sent themselves, the longest waiting first. */
export function ownInvitations(tx: CompanyTx, actor: Actor) {
  return tx
    .select()
    .from(invitation)
    .where(
      and(
        eq(invitation.tenantId, actor.companyId),
        eq(invitation.invitedBy, ownIdOf(actor)),
        isOpen,
      ),
    )
    .orderBy(asc(invitation.renewedAt), asc(invitation.id));
}

/** The invite by which a person came in; `null` for who made the company. */
export async function takenInvitation(tx: CompanyTx, { companyId, memberId }: Actor) {
  const [row] = await tx
    .select({ invitedBy: invitation.invitedBy })
    .from(invitation)
    .where(and(eq(invitation.tenantId, companyId), eq(invitation.acceptedBy, memberId)))
    .limit(1);
  return row ?? null;
}

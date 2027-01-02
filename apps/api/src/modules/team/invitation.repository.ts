import { companyProfile, type Db, invitation, membership, role } from '@raylinea/db';
import { and, desc, eq, isNull, or, type SQL, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { AnyTx, CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export const isOpen = and(isNull(invitation.acceptedAt), isNull(invitation.revokedAt));

/** An address or a number, as the invite names the person. */
export interface Contact {
  readonly email: string | null;
  readonly phoneE164: string | null;
}

const sameContact = (
  columns:
    | { email: typeof membership.email; phoneE164: typeof membership.phoneE164 }
    | typeof invitation,
  { email, phoneE164 }: Contact,
) =>
  or(
    email === null ? undefined : eq(columns.email, email),
    phoneE164 === null ? undefined : eq(columns.phoneE164, phoneE164),
  );

const senderRole = alias(role, 'sender_role');

/** An invite with the role it gives and the person who stands for it, as they are now. */
export function readInvitations(db: CompanyTx | AnyTx | Db) {
  return db
    .select({
      invitation,
      role,
      companyName: companyProfile.brandName,
      logoFileId: companyProfile.logoFileId,
      sender: membership,
      senderRole,
    })
    .from(invitation)
    .innerJoin(companyProfile, eq(companyProfile.tenantId, invitation.tenantId))
    .innerJoin(role, and(eq(role.tenantId, invitation.tenantId), eq(role.id, invitation.roleId)))
    .innerJoin(
      membership,
      and(eq(membership.tenantId, invitation.tenantId), eq(membership.id, invitation.invitedBy)),
    )
    .innerJoin(
      senderRole,
      and(eq(senderRole.tenantId, membership.tenantId), eq(senderRole.id, membership.roleId)),
    );
}
export type InvitationRow = Awaited<ReturnType<typeof listInvitations>>[number];

export async function listInvitations(tx: CompanyTx, companyId: string) {
  return readInvitations(tx)
    .where(and(eq(invitation.tenantId, companyId), isOpen))
    .orderBy(desc(invitation.renewedAt), desc(invitation.id));
}

/** Holds the invite first, and only then reads its role and its sender: as they are after the wait. */
export async function holdInvitation(tx: CompanyTx | AnyTx, isOne: SQL | undefined) {
  await tx.select({ id: invitation.id }).from(invitation).where(isOne).for('update');
  return readInvitations(tx).where(isOne);
}

/** One open invite, held until the transaction ends, or the shared 404. */
export async function lockInvitation(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<InvitationRow> {
  const isOne = and(eq(invitation.tenantId, companyId), eq(invitation.id, id), isOpen);
  return foundOne(await holdInvitation(tx, isOne));
}

export async function isMember(
  tx: CompanyTx,
  companyId: string,
  contact: Contact,
): Promise<boolean> {
  const rows = await tx
    .select({ id: membership.id })
    .from(membership)
    .where(
      and(
        eq(membership.tenantId, companyId),
        isNull(membership.offAt),
        sameContact(membership, contact),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** What the next invite starts with: who takes on a crew gives the same role many times. */
export async function lastRoleGiven(
  tx: CompanyTx,
  companyId: string,
  byId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ roleId: invitation.roleId })
    .from(invitation)
    .where(and(eq(invitation.tenantId, companyId), eq(invitation.invitedBy, byId)))
    .orderBy(desc(invitation.createdAt), desc(invitation.id))
    .limit(1);
  return row?.roleId ?? null;
}

/** Two invites to one address at the same moment take their turns here. */
export async function addInvitation(
  tx: CompanyTx,
  values: typeof invitation.$inferInsert & Contact,
): Promise<string> {
  const { tenantId } = values;
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`invite:${tenantId}`}))`);
  await tx
    .update(invitation)
    .set({ revokedAt: new Date() })
    .where(and(eq(invitation.tenantId, tenantId), isOpen, sameContact(invitation, values)));
  const rows = await tx.insert(invitation).values(values).returning({ id: invitation.id });
  return foundOne(rows).id;
}

export async function changeInvitation(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<typeof invitation.$inferInsert>,
): Promise<void> {
  await tx
    .update(invitation)
    .set(values)
    .where(and(eq(invitation.tenantId, companyId), eq(invitation.id, id)));
}

/** Takes back what a person who leaves has sent: they stand for nobody any more. */
export async function revokeInvitationsOf(tx: CompanyTx, companyId: string, memberId: string) {
  return tx
    .update(invitation)
    .set({ revokedAt: new Date() })
    .where(and(eq(invitation.tenantId, companyId), eq(invitation.invitedBy, memberId), isOpen))
    .returning({ id: invitation.id, name: invitation.name });
}

/** The open invites that ran out and of which nobody was told yet. Telling them is once. */
export async function takeExpired(tx: CompanyTx, companyId: string, now: Date) {
  return tx
    .update(invitation)
    .set({ expiryToldAt: now })
    .where(
      and(
        eq(invitation.tenantId, companyId),
        isOpen,
        isNull(invitation.expiryToldAt),
        sql`${invitation.expiresAt} <= ${now.toISOString()}::timestamptz`,
      ),
    )
    .returning({
      id: invitation.id,
      name: invitation.name,
      invitedBy: invitation.invitedBy,
    });
}

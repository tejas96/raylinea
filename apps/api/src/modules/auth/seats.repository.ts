import { companyProfile, membership, role } from '@raylinea/db';
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** A member who is not switched off, with the role they hold now. */
export async function readSeat(tx: CompanyTx, companyId: string, memberId: string) {
  const [row] = await tx
    .select({ member: membership, role })
    .from(membership)
    .innerJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
    .where(
      and(
        eq(membership.tenantId, companyId),
        eq(membership.id, memberId),
        isNull(membership.offAt),
      ),
    );
  return row ?? null;
}

/** Shuts the place of a person here until somebody lets them in again. `null`: they were never here. */
export async function closeSeat(tx: CompanyTx, companyId: string, personId: string, now: Date) {
  const [row] = await tx
    .update(membership)
    .set({ closedAt: now })
    .where(and(eq(membership.tenantId, companyId), eq(membership.personId, personId)))
    .returning();
  return row ?? null;
}

/** Opens it again: `false` when it was open. */
export async function openSeat(tx: CompanyTx, companyId: string, memberId: string) {
  const { count } = await tx
    .update(membership)
    .set({ closedAt: null })
    .where(
      and(
        eq(membership.tenantId, companyId),
        eq(membership.id, memberId),
        isNotNull(membership.closedAt),
      ),
    );
  return count > 0;
}

export async function readRole(tx: CompanyTx, companyId: string, roleId: string) {
  const [row] = await tx
    .select()
    .from(role)
    .where(and(eq(role.tenantId, companyId), eq(role.id, roleId)));
  return row ?? null;
}

export async function readProfile(tx: CompanyTx, companyId: string) {
  const [row] = await tx
    .select()
    .from(companyProfile)
    .where(eq(companyProfile.tenantId, companyId));
  if (row === undefined) throw new Error('a company has no profile');
  return row;
}

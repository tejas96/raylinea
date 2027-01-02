import { companyProfile, membership, role } from '@raylinea/db';
import { and, eq, isNull } from 'drizzle-orm';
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

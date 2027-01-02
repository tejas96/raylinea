import { membership, role } from '@raylinea/db';
import { type Permissions, permissionsOf } from '@raylinea/domain';
import { and, eq, isNull } from 'drizzle-orm';
import type { CompanyTx } from './company-db';

/** What a member may do now; `null` for one who is not in the company, or switched off. */
export async function permissionsOfMember(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<Permissions | null> {
  const [seat] = await tx
    .select({ isOwner: membership.isOwner, rights: role.rights, hiddenPages: role.hiddenPages })
    .from(membership)
    .innerJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
    .where(
      and(
        eq(membership.tenantId, companyId),
        eq(membership.id, memberId),
        isNull(membership.offAt),
      ),
    );
  return seat === undefined ? null : permissionsOf(seat, seat.isOwner);
}

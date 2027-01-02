import { membership, role } from '@raylinea/db';
import { permissionsOf, type Right } from '@raylinea/domain';
import { and, eq, isNull } from 'drizzle-orm';
import type { CompanyTx } from './company-db';

/** The members who may do something now, the owner among them: for a notice to whoever can act on it. */
export async function rightHolders(
  tx: CompanyTx,
  companyId: string,
  right: Right,
): Promise<string[]> {
  const rows = await tx
    .select({
      id: membership.id,
      isOwner: membership.isOwner,
      rights: role.rights,
      hiddenPages: role.hiddenPages,
    })
    .from(membership)
    .innerJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
    .where(and(eq(membership.tenantId, companyId), isNull(membership.offAt)));
  return rows
    .filter(({ isOwner, ...stored }) => permissionsOf(stored, isOwner).rights.has(right))
    .map(({ id }) => id);
}

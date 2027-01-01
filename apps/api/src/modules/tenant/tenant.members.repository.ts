import { membershipRole, type TenantScopedDb, tenantMembership, userAccount } from '@raylinea/db';
import type { MembershipStatus, RolePreset } from '@raylinea/domain';
import { loginPhoneOf } from '@raylinea/server/db/members.repository';
import { and, eq, inArray } from 'drizzle-orm';

/**
 * The roster's row and how it is read — one shape for the roster page and for the row a guarded
 * transition answers with, so the two cannot drift.
 */

export interface MemberRow {
  readonly membershipId: string;
  readonly userId: string;
  readonly name: string | null;
  readonly phoneE164: string;
  readonly roles: readonly RolePreset[];
  readonly status: MembershipStatus;
  readonly lastActiveAt: Date | null;
}

/** The roster's columns, joined to the account under its own policy. */
export function memberQuery(tx: TenantScopedDb) {
  return tx
    .select({
      membershipId: tenantMembership.id,
      userId: userAccount.id,
      name: userAccount.name,
      phoneE164: loginPhoneOf(userAccount),
      status: tenantMembership.status,
      lastActiveAt: tenantMembership.lastActiveAt,
    })
    .from(tenantMembership)
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId));
}

/** Every preset each row's membership holds, in one read over the membership index. */
export async function withRoles(
  tx: TenantScopedDb,
  tenantId: string,
  rows: readonly Omit<MemberRow, 'roles'>[],
): Promise<MemberRow[]> {
  const ids = rows.map((row) => row.membershipId);
  const held =
    ids.length === 0
      ? []
      : await tx
          .select({
            membershipId: membershipRole.membershipId,
            rolePreset: membershipRole.rolePreset,
          })
          .from(membershipRole)
          .where(
            and(eq(membershipRole.tenantId, tenantId), inArray(membershipRole.membershipId, ids)),
          )
          // The enum's declaration order IS the matrix order, so chips render in that order.
          .orderBy(membershipRole.rolePreset);
  return rows.map((row) => ({
    ...row,
    roles: held.filter((r) => r.membershipId === row.membershipId).map((r) => r.rolePreset),
  }));
}

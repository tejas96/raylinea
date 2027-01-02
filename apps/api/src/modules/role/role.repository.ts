import { invitation, membership, role } from '@raylinea/db';
import type { RolePreset } from '@raylinea/domain';
import { and, arrayContains, asc, count, desc, eq, isNotNull, isNull, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type RoleRow = typeof role.$inferSelect;

export async function readRoles(tx: CompanyTx, companyId: string): Promise<RoleRow[]> {
  return tx
    .select()
    .from(role)
    .where(eq(role.tenantId, companyId))
    .orderBy(desc(role.isReady), asc(role.createdAt), asc(role.id));
}

/** The role, held until the transaction ends, or the shared 404. */
export async function lockRole(tx: CompanyTx, companyId: string, id: string): Promise<RoleRow> {
  const rows = await tx
    .select()
    .from(role)
    .where(and(eq(role.tenantId, companyId), eq(role.id, id)))
    .for('update');
  return foundOne(rows);
}

export async function readyRole(
  tx: CompanyTx,
  companyId: string,
  preset: RolePreset,
): Promise<RoleRow> {
  const rows = await tx
    .select()
    .from(role)
    .where(and(eq(role.tenantId, companyId), eq(role.preset, preset), eq(role.isReady, true)));
  return foundOne(rows);
}

/** How many people hold each role, those who are switched off left out. */
export async function countPeople(
  tx: CompanyTx,
  companyId: string,
): Promise<ReadonlyMap<string, number>> {
  const rows = await tx
    .select({ roleId: membership.roleId, people: count() })
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), isNull(membership.offAt)))
    .groupBy(membership.roleId);
  return new Map(rows.map(({ roleId, people }) => [roleId, people]));
}

/** `null` when the company has a role of that name already. */
export async function addRole(
  tx: CompanyTx,
  values: typeof role.$inferInsert,
): Promise<RoleRow | null> {
  const [added] = await tx.insert(role).values(values).onConflictDoNothing().returning();
  return added ?? null;
}

export async function isNameTaken(
  tx: CompanyTx,
  companyId: string,
  name: string,
  exceptId: string,
): Promise<boolean> {
  const rows = await tx
    .select({ id: role.id })
    .from(role)
    .where(
      and(
        eq(role.tenantId, companyId),
        sql`lower(${role.name}) = lower(${name})`,
        sql`${role.id} <> ${exceptId}`,
      ),
    );
  return rows.length > 0;
}

export async function changeRole(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<RoleRow>,
): Promise<RoleRow> {
  const rows = await tx
    .update(role)
    .set(values)
    .where(and(eq(role.tenantId, companyId), eq(role.id, id)))
    .returning();
  return foundOne(rows);
}

/** Whether anybody still hangs on a role: a person, switched off or not, or an invite that can be used. */
export async function isInUse(tx: CompanyTx, companyId: string, id: string): Promise<boolean> {
  const [person, invite] = await Promise.all([
    tx
      .select({ id: membership.id })
      .from(membership)
      .where(and(eq(membership.tenantId, companyId), eq(membership.roleId, id)))
      .limit(1),
    tx
      .select({ id: invitation.id })
      .from(invitation)
      .where(
        and(
          eq(invitation.tenantId, companyId),
          eq(invitation.roleId, id),
          isNull(invitation.acceptedAt),
          isNull(invitation.revokedAt),
        ),
      )
      .limit(1),
  ]);
  return person.length + invite.length > 0;
}

/** Everybody and every invite of one role goes to another. */
export async function moveToRole(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  await tx
    .update(membership)
    .set({ roleId: toId, version: sql`${membership.version} + 1`, updatedAt: new Date() })
    .where(and(eq(membership.tenantId, companyId), eq(membership.roleId, fromId)));
  // Who could give work to these people still can, under the role they have now.
  await tx
    .update(role)
    .set({ givesTo: sql`array_replace(${role.givesTo}, ${fromId}::uuid, ${toId}::uuid)` })
    .where(and(eq(role.tenantId, companyId), arrayContains(role.givesTo, [fromId])));
  await tx
    .update(invitation)
    .set({ roleId: toId })
    .where(and(eq(invitation.tenantId, companyId), eq(invitation.roleId, fromId)));
}

/** With the invites that are over: they name the role, and nobody can use them any more. */
export async function deleteRole(tx: CompanyTx, companyId: string, id: string): Promise<void> {
  await tx
    .delete(invitation)
    .where(
      and(
        eq(invitation.tenantId, companyId),
        eq(invitation.roleId, id),
        or(isNotNull(invitation.acceptedAt), isNotNull(invitation.revokedAt)),
      ),
    );
  await tx
    .update(role)
    .set({ givesTo: sql`array_remove(${role.givesTo}, ${id}::uuid)` })
    .where(and(eq(role.tenantId, companyId), arrayContains(role.givesTo, [id])));
  await tx.delete(role).where(and(eq(role.tenantId, companyId), eq(role.id, id)));
}

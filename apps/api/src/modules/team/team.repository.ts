import type { ListQuery } from '@raylinea/contracts';
import { membership, role } from '@raylinea/db';
import { isFromOutside, WORK_NEEDS, type WorkKindName } from '@raylinea/domain';
import {
  and,
  arrayContains,
  count,
  eq,
  inArray,
  isNotNull,
  isNull,
  not,
  or,
  type SQL,
} from 'drizzle-orm';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { holdsText, listClauses } from '../../common/db/list-clauses';

export type MemberRow = typeof membership.$inferSelect;
export interface Seat {
  readonly member: MemberRow;
  readonly role: typeof role.$inferSelect;
}

function seenBy({ companyId, memberId, role: { preset } }: Actor): SQL | undefined {
  return and(
    eq(membership.tenantId, companyId),
    isFromOutside(preset) ? eq(membership.id, memberId) : undefined,
  );
}

const withRole = and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId));

/** The same rule as `mayTakeWork`. */
function canTake(kind: WorkKindName): SQL | undefined {
  const { right, page } = WORK_NEEDS[kind];
  return or(
    eq(membership.isOwner, true),
    and(arrayContains(role.rights, [right]), not(arrayContains(role.hiddenPages, [page]))),
  );
}

export async function listMembers(
  tx: CompanyTx,
  actor: Actor,
  query: ListQuery & { readonly state: 'on' | 'off' | 'all'; readonly takes?: WorkKindName },
): Promise<{ rows: Seat[]; totalCount: number }> {
  const clauses = listClauses(query, {
    id: membership.id,
    sort: {
      name: membership.name,
      joinedAt: membership.joinedAt,
      lastSeenAt: membership.lastSeenAt,
    },
    start: { sort: 'name', direction: 'asc' },
    search: [membership.name, membership.email, membership.phoneE164],
    filter: {
      name: { value: membership.name },
      email: { value: membership.email },
      phoneE164: { value: membership.phoneE164 },
      roleId: { value: membership.roleId },
      joinedAt: { value: membership.joinedAt, as: 'instant' },
      lastSeenAt: { value: membership.lastSeenAt, as: 'instant' },
    },
    timeZone: actor.timeZone,
  });
  const inState = {
    on: isNull(membership.offAt),
    off: isNotNull(membership.offAt),
    all: undefined,
  };
  const where = and(
    seenBy(actor),
    inState[query.state],
    query.takes === undefined ? undefined : canTake(query.takes),
    clauses.where,
  );
  const [rows, [counted]] = await Promise.all([
    tx
      .select({ member: membership, role })
      .from(membership)
      .innerJoin(role, withRole)
      .where(where)
      .orderBy(...clauses.orderBy)
      .limit(clauses.limit)
      .offset(clauses.offset),
    tx.select({ count: count() }).from(membership).innerJoin(role, withRole).where(where),
  ]);
  return { rows, totalCount: counted?.count ?? 0 };
}

export async function readMembers(
  tx: CompanyTx,
  actor: Actor,
  ids: readonly string[],
): Promise<Seat[]> {
  return tx
    .select({ member: membership, role })
    .from(membership)
    .innerJoin(role, withRole)
    .where(and(seenBy(actor), inArray(membership.id, [...ids])));
}

export async function findMembers(
  tx: CompanyTx,
  actor: Actor,
  text: string,
  limit: number,
): Promise<Seat[]> {
  return tx
    .select({ member: membership, role })
    .from(membership)
    .innerJoin(role, withRole)
    .where(
      and(
        seenBy(actor),
        isNull(membership.offAt),
        holdsText([membership.name, membership.email, membership.phoneE164], text),
      ),
    )
    .orderBy(membership.name, membership.id)
    .limit(limit);
}

/** One person, held until the transaction ends, or the shared 404. */
export async function lockMember(tx: CompanyTx, actor: Actor, id: string): Promise<Seat> {
  const isOne = and(seenBy(actor), eq(membership.id, id));
  await tx.select({ id: membership.id }).from(membership).where(isOne).for('update');
  // Only now the role: after a wait for the lock, the first read would still see the one from before.
  const rows = await tx
    .select({ member: membership, role })
    .from(membership)
    .innerJoin(role, withRole)
    .where(isOne);
  return foundOne(rows);
}

export async function changeMember(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<MemberRow>,
): Promise<void> {
  await tx
    .update(membership)
    .set(values)
    .where(and(eq(membership.tenantId, companyId), eq(membership.id, id)));
}

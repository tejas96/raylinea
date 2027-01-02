import { HttpStatus } from '@nestjs/common';
import type { MemberFace } from '@raylinea/contracts';
import { membership } from '@raylinea/db';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { EventActor } from '../auth/actor';
import { ContractException } from '../errors/contract-exception';
import type { CompanyTx } from './company-db';

/** The columns that say which state of a row somebody saw. */
interface Versioned {
  readonly version: number;
  readonly updatedAt: Date;
  readonly updatedBy: string | null;
}

/** The members behind the ids on any record, as its answer shows them: switched off or not. */
export async function memberFaces(
  tx: CompanyTx,
  companyId: string,
  ids: Iterable<string | null>,
): Promise<ReadonlyMap<string, MemberFace>> {
  const wanted = [...new Set(ids)].filter((id) => id !== null);
  if (wanted.length === 0) return new Map();
  const rows = await tx
    .select({ id: membership.id, name: membership.name, photoFileId: membership.photoFileId })
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), inArray(membership.id, wanted)));
  return new Map(rows.map((row) => [row.id, row]));
}

/** The names alone, for the "by whom" of any record. */
export async function memberNames(
  tx: CompanyTx,
  companyId: string,
  ids: Iterable<string | null>,
): Promise<ReadonlyMap<string, string>> {
  const faces = await memberFaces(tx, companyId, ids);
  return new Map([...faces].map(([id, { name }]) => [id, name]));
}

/** Whether a member can be given something: there, and not switched off. */
export async function isActiveMember(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<boolean> {
  const active = and(
    eq(membership.tenantId, companyId),
    eq(membership.id, id),
    isNull(membership.offAt),
  );
  return (await tx.$count(membership, active)) > 0;
}

/** Whether a member has one of these roles now. */
export async function hasRoleOf(
  tx: CompanyTx,
  companyId: string,
  id: string,
  roleIds: readonly string[],
): Promise<boolean> {
  const one = and(
    eq(membership.tenantId, companyId),
    eq(membership.id, id),
    inArray(membership.roleId, [...roleIds]),
  );
  return (await tx.$count(membership, one)) > 0;
}

/**
 * Refuses a change of a row that somebody changed since it was read, and says who and when. Read the
 * row `for update` first, so that two changes at once do not both pass.
 */
export async function refuseStale(
  tx: CompanyTx,
  companyId: string,
  row: Versioned,
  seen: number,
): Promise<void> {
  if (row.version === seen) return;
  const names = await memberNames(tx, companyId, [row.updatedBy]);
  throw new ContractException(
    'CONFLICT',
    'Somebody else changed this meanwhile.',
    HttpStatus.CONFLICT,
    undefined,
    {
      changedBy: names.get(row.updatedBy ?? '') ?? '',
      changedAt: row.updatedAt.toISOString(),
    },
  );
}

/** What each change of such a row writes beside its own fields. */
export function nextVersion(row: Pick<Versioned, 'version'>, actor: EventActor) {
  return { version: row.version + 1, updatedAt: new Date(), updatedBy: actor.memberId };
}

/** The same for its first state. */
export function firstVersion(actor: EventActor) {
  const now = new Date();
  return { version: 1, createdAt: now, updatedAt: now, updatedBy: actor.memberId };
}

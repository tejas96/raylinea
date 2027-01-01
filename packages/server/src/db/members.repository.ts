import type { MemberRef } from '@raylinea/contracts';
import { type DbTransaction, tenantMembership, userAccount } from '@raylinea/db/studio';
import type { Capability, Rights, UiLanguage } from '@raylinea/domain';
import { type AnyColumn, and, asc, eq, type SQL, sql } from 'drizzle-orm';
import { companyPeople } from './company-people';

/* The people of a company as every module reads them: how one is named, and who holds what. */

/**
 * How a member reads on a record: their name, else their number — never blank. `null` only
 * where the account is left-joined and absent.
 */
export function memberNameOf(account: {
  name: AnyColumn;
  phoneE164: AnyColumn;
  contactPhoneE164: AnyColumn;
}): SQL<string | null> {
  return sql<
    string | null
  >`coalesce(${account.name}, ${account.phoneE164}, ${account.contactPhoneE164})`;
}

/**
 * The phone an account signs in with. Each account of the product has one; a person in the studio's
 * own database may not, so studio code reads `shownPhone`'s answers instead.
 */
export const loginPhoneOf = (account: { phoneE164: AnyColumn }): SQL<string> =>
  sql<string>`${account.phoneE164}`;

/** The phone a person is reached on: the one they sign in with, else the one that is only shown. */
export const shownPhone = sql<
  string | null
>`coalesce(${userAccount.phoneE164}, ${userAccount.contactPhoneE164})`;

/** An active member of the company as a task or a visit names them, with what they hold. */
export interface ActiveMember {
  readonly userId: string;
  readonly name: string | null;
  readonly phoneE164: string | null;
  readonly rights: Rights;
}

/**
 * The person as an ACTIVE member of this company — `null` for a deactivated one, someone in another
 * company or no one: a task or a visit is never handed to a person who cannot open it.
 */
export async function activeMemberOf(
  tx: DbTransaction,
  tenantId: string,
  userId: string,
): Promise<ActiveMember | null> {
  const rights = await companyPeople().rightsOf(tx, tenantId, userId);
  if (rights === null) return null;
  const [account] = await tx
    .select({ name: userAccount.name, phoneE164: shownPhone })
    .from(userAccount)
    .where(eq(userAccount.id, userId));
  return account === undefined ? null : { userId, ...account, rights };
}

/** An account joined in full always has a name or a number, so its name never reads null here. */
export const memberName = sql<string>`${memberNameOf(userAccount)}`;

/**
 * The company's ACTIVE members who hold `capability` — a deactivated member is never
 * offered — by name; just the one named when `onlyUserId` is given. A list a picker shows
 * and the check its write makes read this one query, so the two cannot disagree.
 */
export async function activeMembersHolding(
  tx: DbTransaction,
  tenantId: string,
  capability: Capability,
  onlyUserId?: string,
): Promise<MemberRef[]> {
  return tx
    .select({ userId: userAccount.id, name: memberName })
    .from(tenantMembership)
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId))
    .where(
      and(
        activeIn(tenantId),
        companyPeople().holds(capability),
        onlyUserId === undefined ? undefined : eq(userAccount.id, onlyUserId),
      ),
    )
    .orderBy(memberName, userAccount.id);
}

/** Over a row of `tenant_membership`: an active person of this company. */
const activeIn = (tenantId: string) =>
  and(eq(tenantMembership.tenantId, tenantId), eq(tenantMembership.status, 'active'));

/**
 * The company's active owners: Raylinea's EPC Owners, or the editors of the separate studio. Either pool's
 * transaction will do, so the tenant is named in the query itself — under the admin pool it is the
 * only thing keeping one company's notice out of another's.
 */
export async function activeOwnersOf(
  tx: DbTransaction,
  tenantId: string,
): Promise<{ readonly userId: string; readonly language: UiLanguage }[]> {
  return tx
    .select({ userId: userAccount.id, language: userAccount.interfaceLanguage })
    .from(tenantMembership)
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId))
    .where(and(activeIn(tenantId), companyPeople().isOwner()));
}

/** A person of this company as a document names them: the cover's "Prepared by". */
export interface NamedPerson {
  readonly userId: string;
  readonly name: string;
  readonly phoneE164: string | null;
}

export async function personNamed(tx: DbTransaction, userId: string): Promise<NamedPerson> {
  const [row] = await tx
    .select({ name: memberNameOf(userAccount), phoneE164: shownPhone })
    .from(userAccount)
    .where(eq(userAccount.id, userId));
  return { userId, name: row?.name ?? '', phoneE164: row?.phoneE164 ?? null };
}

/**
 * The company's first active owner: whose number is the company's contact fact until
 * it sets its own, and who can add a company fact a rep finds missing.
 */
export async function companyOwner(
  tx: DbTransaction,
  tenantId: string,
): Promise<NamedPerson | null> {
  const [row] = await tx
    .select({
      userId: userAccount.id,
      name: memberNameOf(userAccount),
      phoneE164: shownPhone,
    })
    .from(tenantMembership)
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId))
    .where(and(activeIn(tenantId), companyPeople().isOwner()))
    .orderBy(asc(tenantMembership.id))
    .limit(1);
  return row === undefined ? null : { ...row, name: row.name ?? '' };
}

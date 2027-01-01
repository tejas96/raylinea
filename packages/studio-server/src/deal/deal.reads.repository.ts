import type { MemberRef } from '@raylinea/contracts';
import type { DbTransaction } from '@raylinea/db/studio';
import { type Capability, type LeadScope, may } from '@raylinea/domain';
import type { Reader } from '@raylinea/server/auth/reader';
import { activeMemberOf } from '@raylinea/server/db/members.repository';
import { memberRefOf } from '@raylinea/server/wire-parts';
import { and, asc, eq, getViewSelectedFields, isNull, type SQL } from 'drizzle-orm';
import { type DealRef, dealHost } from './deal.host';
import { deal, dealContact, rowsFrom } from './deal.rows.repository';

/** The host's deals, as the set that a query joins; its columns are those of `deal`. */
export const dealRows = (): typeof deal => rowsFrom(deal, dealHost().tables.deals);

/** The host's contacts, as the set that a query joins; its columns are those of `dealContact`. */
export const dealContactRows = (): typeof dealContact =>
  rowsFrom(dealContact, dealHost().tables.contacts);

/** Whether a deal is in reach, for a query that joins `dealRows()`. */
export const dealInReach = (scope: LeadScope, actorId: string): SQL =>
  dealHost().tables.reach(scope, actorId);

/** The deal where the reader may see it, with no lock; `null` answers 404. */
export async function dealOfReader(
  tx: DbTransaction,
  reader: Reader,
  dealId: string,
): Promise<(DealRef & { readonly state: (typeof deal.$inferSelect)['state'] }) | null> {
  const [found] = await tx
    .select({
      tenantId: deal.tenantId,
      id: deal.id,
      customerId: deal.customerId,
      state: deal.state,
    })
    .from(dealRows())
    .where(
      and(
        eq(deal.tenantId, reader.tenantId),
        eq(deal.id, dealId),
        dealInReach(reader.scope, reader.actorId),
      ),
    );
  return found ?? null;
}

/** One deal of the company, whoever may see it. */
export async function dealOfCompany(tx: DbTransaction, tenantId: string, dealId: string) {
  const [found] = await tx
    // Named, as a set made of SQL has no list of its own: `select()` alone would read nothing.
    .select(getViewSelectedFields(deal))
    .from(dealRows())
    .where(and(eq(deal.tenantId, tenantId), eq(deal.id, dealId)));
  return found ?? null;
}

/** The people a customer named: who a link can be made for. */
export function contactsOfCustomer(
  tx: DbTransaction,
  tenantId: string,
  customerId: string,
): Promise<{ id: string; name: string }[]> {
  return tx
    .select({ id: dealContact.id, name: dealContact.name })
    .from(dealContactRows())
    .where(
      and(
        eq(dealContact.tenantId, tenantId),
        eq(dealContact.customerId, customerId),
        isNull(dealContact.removedAt),
      ),
    )
    .orderBy(asc(dealContact.name), asc(dealContact.id));
}

/**
 * The person as a record names them, when they are an active member who may do `capability` and
 * sees this deal; else `null`.
 */
export async function memberWhoMay(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
  userId: string,
  capability: Capability,
): Promise<MemberRef | null> {
  const member = await activeMemberOf(tx, tenantId, userId);
  if (member === null) return null;
  if (!may(member.rights, capability)) return null;
  const [reached] = await tx
    .select({ id: deal.id })
    .from(dealRows())
    .where(
      and(
        eq(deal.tenantId, tenantId),
        eq(deal.id, dealId),
        dealInReach(member.rights.leads, userId),
      ),
    );
  return reached === undefined ? null : memberRefOf(userId, member.name ?? member.phoneE164);
}

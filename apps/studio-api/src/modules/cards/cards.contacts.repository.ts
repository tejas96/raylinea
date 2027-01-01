import type { DealCard } from '@raylinea/contracts';
import { type DbTransaction, dealCard, dealContact } from '@raylinea/db/studio';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';

type Contacts = DealCard['customer']['contacts'];

/**
 * The people a customer named, as a deal's card changes them. Two deals of one customer share these
 * people, so a card adds or renames the ones it did not list so before, and takes away only the ones
 * that its own card before had and no other deal's card still lists. One taken away is marked and no
 * longer offered, and a link made for them keeps their name. The deal's own row holds the new card by
 * now. `was`: the customer that the deal had before.
 */
export async function takeContacts(
  tx: DbTransaction,
  of: {
    readonly tenantId: string;
    readonly dealId: string;
    readonly customerId: string;
    readonly was: string | null;
  },
  listed: Contacts,
  before: Contacts,
  now: Date,
): Promise<void> {
  const { tenantId, dealId, customerId, was } = of;
  const joined = was !== null && was !== customerId;
  if (joined) await moveContacts(tx, tenantId, was, customerId);
  const nameBefore = new Map(before.map(({ ref, name }) => [ref, name]));
  const told = listed.filter(({ ref, name }) => joined || nameBefore.get(ref) !== name);
  if (told.length > 0) {
    await tx
      .insert(dealContact)
      .values(told.map(({ ref, name }) => ({ tenantId, customerId, externalRef: ref, name })))
      .onConflictDoUpdate({
        target: [dealContact.tenantId, dealContact.customerId, dealContact.externalRef],
        set: { name: sql`excluded.name`, removedAt: null },
      });
  }
  const left = before.filter(({ ref }) => !listed.some((contact) => contact.ref === ref));
  if (left.length === 0) return;
  await tx
    .update(dealContact)
    .set({ removedAt: now })
    .where(
      and(
        eq(dealContact.tenantId, tenantId),
        eq(dealContact.customerId, customerId),
        isNull(dealContact.removedAt),
        inArray(
          dealContact.externalRef,
          left.map(({ ref }) => ref),
        ),
        sql`not exists (select 1 from ${dealCard} other where other.tenant_id = ${tenantId} and other.customer_id = ${customerId} and other.deal_id <> ${dealId} and other.last_card -> 'customer' -> 'contacts' @> jsonb_build_array(jsonb_build_object('ref', ${dealContact.externalRef})))`,
      ),
    );
}

/**
 * A deal that joins a customer brings its contacts along, so the links made for them still name one of
 * that customer's people. They stay where another deal has the old customer, or the new one has them.
 */
async function moveContacts(
  tx: DbTransaction,
  tenantId: string,
  from: string,
  to: string,
): Promise<void> {
  const others = await tx.$count(
    dealCard,
    and(eq(dealCard.tenantId, tenantId), eq(dealCard.customerId, from)),
  );
  if (others > 0) return;
  await tx
    .update(dealContact)
    .set({ customerId: to })
    .where(
      and(
        eq(dealContact.tenantId, tenantId),
        eq(dealContact.customerId, from),
        sql`not exists (select 1 from ${dealContact} held where held.tenant_id = ${tenantId} and held.customer_id = ${to} and held.external_ref = ${dealContact.externalRef})`,
      ),
    );
}

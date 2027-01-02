import {
  connection,
  customer,
  customerContact,
  event,
  lead,
  membership,
  note,
  site,
  talk,
  task,
} from '@raylinea/db';
import { and, eq, gt, inArray, isNull, ne, or } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** Everybody of the team with a name, to know whom a sheet means. */
export async function namesOfTeam(tx: CompanyTx, companyId: string) {
  return tx
    .select({ id: membership.id, name: membership.name })
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), isNull(membership.offAt)));
}

/** Who here has one of these numbers or addresses already. */
export async function whoHas(
  tx: CompanyTx,
  companyId: string,
  contacts: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const found = new Map<string, string>();
  if (contacts.length === 0) return found;
  const some = [...contacts];
  const isHere = and(
    eq(customer.tenantId, companyId),
    isNull(customer.clearedAt),
    isNull(customer.archivedAt),
  );
  const people = await tx
    .select({
      id: customer.id,
      phone: customer.phone,
      phone2: customer.phone2,
      email: customer.email,
    })
    .from(customer)
    .where(
      and(
        isHere,
        or(
          inArray(customer.phone, some),
          inArray(customer.phone2, some),
          inArray(customer.email, some),
        ),
      ),
    );
  const others = await tx
    .select({ id: customerContact.customerId, phone: customerContact.phone })
    .from(customerContact)
    .innerJoin(
      customer,
      and(
        eq(customer.tenantId, customerContact.tenantId),
        eq(customer.id, customerContact.customerId),
      ),
    )
    .where(and(isHere, inArray(customerContact.phone, some)));
  for (const { id, phone } of others) if (phone !== null) found.set(phone, id);
  for (const { id, ...has } of people) {
    for (const contact of Object.values(has)) if (contact !== null) found.set(contact, id);
  }
  return found;
}

/** The leads of an import with which somebody did something after it was saved. */
export async function touchedSince(
  tx: CompanyTx,
  companyId: string,
  leadIds: readonly string[],
  since: Date,
): Promise<ReadonlySet<string>> {
  if (leadIds.length === 0) return new Set();
  const rows = await tx
    .selectDistinct({ leadId: event.leadId })
    .from(event)
    .where(
      and(
        eq(event.tenantId, companyId),
        inArray(event.leadId, [...leadIds]),
        gt(event.at, since),
        ne(event.actorKind, 'system'),
      ),
    );
  return new Set(rows.flatMap(({ leadId }) => (leadId === null ? [] : [leadId])));
}

/** Takes leads that nobody worked on out again, with the people and houses that came with them. */
export async function takeOut(
  tx: CompanyTx,
  companyId: string,
  leadIds: readonly string[],
): Promise<void> {
  if (leadIds.length === 0) return;
  const mine = and(eq(lead.tenantId, companyId), inArray(lead.id, [...leadIds]));
  const gone = await tx
    .select({ customerId: lead.customerId, siteId: lead.siteId })
    .from(lead)
    .where(mine);
  const siteIds = gone.map(({ siteId }) => siteId);
  const customerIds = gone.map(({ customerId }) => customerId);
  await tx
    .delete(note)
    .where(and(eq(note.tenantId, companyId), inArray(note.leadId, [...leadIds])));
  await tx
    .delete(talk)
    .where(and(eq(talk.tenantId, companyId), inArray(talk.leadId, [...leadIds])));
  await tx
    .delete(task)
    .where(and(eq(task.tenantId, companyId), inArray(task.leadId, [...leadIds])));
  await tx.delete(lead).where(mine);
  await tx
    .delete(connection)
    .where(and(eq(connection.tenantId, companyId), inArray(connection.siteId, siteIds)));
  await tx.delete(site).where(and(eq(site.tenantId, companyId), inArray(site.id, siteIds)));
  await tx
    .delete(customer)
    .where(and(eq(customer.tenantId, companyId), inArray(customer.id, customerIds)));
}

import { connection, customer, customerContact, lead, site } from '@raylinea/db';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { type Sight, seenCustomers } from '../../common/deal/lead-sight.repository';

export type CustomerRow = typeof customer.$inferSelect;
export type ContactRow = typeof customerContact.$inferSelect;
export type SiteRow = typeof site.$inferSelect;
export type ConnectionRow = typeof connection.$inferSelect;

export async function readCustomer(tx: CompanyTx, sight: Sight, id: string): Promise<CustomerRow> {
  const rows = await tx
    .select()
    .from(customer)
    .where(and(seenCustomers(tx, sight), eq(customer.id, id)));
  return foundOne(rows);
}

export async function readCustomers(
  tx: CompanyTx,
  sight: Sight,
  ids: readonly string[],
): Promise<CustomerRow[]> {
  if (ids.length === 0) return [];
  return tx
    .select()
    .from(customer)
    .where(and(seenCustomers(tx, sight), inArray(customer.id, [...ids])));
}

/** For the name of an event: whoever asks, and also of one whose data is gone. */
export async function nameOfCustomer(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ name: customer.name })
    .from(customer)
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, id)));
  return row?.name || null;
}

/** The same row, held until the transaction ends. */
export async function lockCustomer(tx: CompanyTx, sight: Sight, id: string): Promise<CustomerRow> {
  const rows = await tx
    .select()
    .from(customer)
    .where(and(seenCustomers(tx, sight), eq(customer.id, id), isNull(customer.clearedAt)))
    .for('update');
  return foundOne(rows);
}

/** The same for the product itself, which works for nobody in particular. */
export async function lockCustomerRow(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<CustomerRow> {
  const rows = await tx
    .select()
    .from(customer)
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, id)))
    .for('update');
  return foundOne(rows);
}

export async function addCustomer(
  tx: CompanyTx,
  values: typeof customer.$inferInsert,
): Promise<CustomerRow> {
  return foundOne(await tx.insert(customer).values(values).returning());
}

export async function changeCustomer(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<CustomerRow>,
): Promise<CustomerRow> {
  const rows = await tx
    .update(customer)
    .set(values)
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, id)))
    .returning();
  return foundOne(rows);
}

export async function contactsOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<ContactRow[]> {
  return tx
    .select()
    .from(customerContact)
    .where(and(eq(customerContact.tenantId, companyId), eq(customerContact.customerId, customerId)))
    .orderBy(asc(customerContact.createdAt), asc(customerContact.id));
}

export async function addContact(
  tx: CompanyTx,
  values: typeof customerContact.$inferInsert,
): Promise<ContactRow> {
  return foundOne(await tx.insert(customerContact).values(values).returning());
}

const isContact = (companyId: string, customerId: string, id: string) =>
  and(
    eq(customerContact.tenantId, companyId),
    eq(customerContact.customerId, customerId),
    eq(customerContact.id, id),
  );

export async function lockContact(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
  id: string,
): Promise<ContactRow> {
  const rows = await tx
    .select()
    .from(customerContact)
    .where(isContact(companyId, customerId, id))
    .for('update');
  return foundOne(rows);
}

export async function changeContact(
  tx: CompanyTx,
  { tenantId, customerId, id }: ContactRow,
  values: Partial<ContactRow>,
): Promise<void> {
  await tx
    .update(customerContact)
    .set(values)
    .where(isContact(tenantId, customerId, id));
}

export async function removeContact(
  tx: CompanyTx,
  { tenantId, customerId, id }: ContactRow,
): Promise<void> {
  await tx.delete(customerContact).where(isContact(tenantId, customerId, id));
}

export async function sitesOf(
  tx: CompanyTx,
  companyId: string,
  customerIds: readonly string[],
): Promise<SiteRow[]> {
  return tx
    .select()
    .from(site)
    .where(
      and(
        eq(site.tenantId, companyId),
        inArray(site.customerId, [...customerIds]),
        isNull(site.archivedAt),
      ),
    )
    .orderBy(asc(site.createdAt), asc(site.id));
}

export async function addSite(tx: CompanyTx, values: typeof site.$inferInsert): Promise<SiteRow> {
  return foundOne(await tx.insert(site).values(values).returning());
}

export async function lockSite(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
  id: string,
): Promise<SiteRow> {
  const rows = await tx
    .select()
    .from(site)
    .where(
      and(
        eq(site.tenantId, companyId),
        eq(site.customerId, customerId),
        eq(site.id, id),
        isNull(site.archivedAt),
      ),
    )
    .for('update');
  return foundOne(rows);
}

export async function changeSite(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<SiteRow>,
): Promise<SiteRow> {
  const rows = await tx
    .update(site)
    .set(values)
    .where(and(eq(site.tenantId, companyId), eq(site.id, id)))
    .returning();
  return foundOne(rows);
}

/** Whether a sale is about this house, also one that is over or deleted. */
export async function isSiteSold(
  tx: CompanyTx,
  companyId: string,
  siteId: string,
): Promise<boolean> {
  return (await tx.$count(lead, and(eq(lead.tenantId, companyId), eq(lead.siteId, siteId)))) > 0;
}

/** The main one first. */
export async function connectionsOf(
  tx: CompanyTx,
  companyId: string,
  siteIds: readonly string[],
): Promise<ConnectionRow[]> {
  if (siteIds.length === 0) return [];
  return tx
    .select()
    .from(connection)
    .where(and(eq(connection.tenantId, companyId), inArray(connection.siteId, [...siteIds])))
    .orderBy(desc(connection.isMain), asc(connection.createdAt), asc(connection.id));
}

/** Before anybody read a bill, people know what a month costs or uses. */
export async function addConnection(
  tx: CompanyTx,
  values: Omit<typeof connection.$inferInsert, 'useKind'> & Partial<Pick<ConnectionRow, 'useKind'>>,
): Promise<ConnectionRow> {
  return foundOne(
    await tx
      .insert(connection)
      .values({ useKind: 'month', ...values })
      .returning(),
  );
}

/** One meter with its house, both held. */
export async function lockConnection(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
  id: string,
): Promise<{ readonly connection: ConnectionRow; readonly site: SiteRow }> {
  const [found] = await tx
    .select({ siteId: connection.siteId })
    .from(connection)
    .where(and(eq(connection.tenantId, companyId), eq(connection.id, id)));
  const house = await lockSite(tx, companyId, customerId, foundOne(found ? [found] : []).siteId);
  const rows = await tx
    .select()
    .from(connection)
    .where(and(eq(connection.tenantId, companyId), eq(connection.id, id)))
    .for('update');
  return { connection: foundOne(rows), site: house };
}

export async function changeConnection(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<ConnectionRow>,
): Promise<ConnectionRow> {
  const rows = await tx
    .update(connection)
    .set(values)
    .where(and(eq(connection.tenantId, companyId), eq(connection.id, id)))
    .returning();
  return foundOne(rows);
}

/** Before another one becomes it: a house has one at a time. */
export async function dropMain(tx: CompanyTx, companyId: string, siteId: string): Promise<void> {
  await tx
    .update(connection)
    .set({ isMain: false })
    .where(
      and(
        eq(connection.tenantId, companyId),
        eq(connection.siteId, siteId),
        eq(connection.isMain, true),
      ),
    );
}

export async function removeConnection(
  tx: CompanyTx,
  { tenantId, id }: ConnectionRow,
): Promise<void> {
  await tx.delete(connection).where(and(eq(connection.tenantId, tenantId), eq(connection.id, id)));
}

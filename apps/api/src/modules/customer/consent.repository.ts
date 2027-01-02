import { consent } from '@raylinea/db';
import type { ConsentWord } from '@raylinea/domain';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { CustomerRow } from './customer.repository';

export type ConsentRow = typeof consent.$inferSelect;

/**
 * Every yes and every stop, the newest first: of these customers, and those that were said for the same
 * number or address. A stop stays with the number when the person who said it is gone.
 */
export async function consentsOf(
  tx: CompanyTx,
  companyId: string,
  people: readonly Pick<CustomerRow, 'id' | 'phone' | 'email'>[],
): Promise<ReadonlyMap<string, readonly (ConsentWord & { readonly row: ConsentRow })[]>> {
  const contacts = people
    .flatMap(({ phone, email }) => [phone, email])
    .filter((one) => one !== null);
  const rows =
    people.length === 0
      ? []
      : await tx
          .select()
          .from(consent)
          .where(
            and(
              eq(consent.tenantId, companyId),
              or(
                inArray(
                  consent.customerId,
                  people.map(({ id }) => id),
                ),
                contacts.length === 0 ? sql`false` : inArray(consent.contact, contacts),
              ),
            ),
          )
          .orderBy(desc(consent.at), desc(consent.id));
  const isTheirs = (row: ConsentRow, one: (typeof people)[number]) =>
    row.customerId === one.id ||
    (row.contact !== null && (row.contact === one.phone || row.contact === one.email));
  return new Map(
    people.map((one) => [
      one.id,
      rows
        .filter((row) => isTheirs(row, one))
        .map((row) => ({
          channel: row.channel,
          purpose: row.purpose,
          state: row.state,
          on: row.at.toISOString().slice(0, 10),
          row,
        })),
    ]),
  );
}

export async function addConsents(
  tx: CompanyTx,
  rows: readonly (typeof consent.$inferInsert)[],
): Promise<void> {
  if (rows.length > 0) await tx.insert(consent).values([...rows]);
}

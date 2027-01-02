import { customer, customerContact, customerPaper, lead, site, talk } from '@raylinea/db';
import { type AnyColumn, and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { holdsText, literal } from '../../common/db/list-clauses';
import { type Sight, seenCustomers } from '../../common/deal/lead-sight.repository';

const TABLES = { site, talk, paper: customerPaper } as const;
export type HungKind = keyof typeof TABLES;

/** The customer of each house, talk or paper, by its name, as far as the reader sees the customer. */
export async function namedByCustomer(
  tx: CompanyTx,
  sight: Sight,
  kind: HungKind,
  ids: readonly string[],
): Promise<{ readonly id: string; readonly customerId: string; readonly label: string }[]> {
  const table: {
    readonly id: AnyColumn;
    readonly tenantId: AnyColumn;
    readonly customerId: AnyColumn;
  } = TABLES[kind];
  return tx
    .select({
      id: sql<string>`${table.id}`,
      customerId: customer.id,
      label: customer.name,
    })
    .from(TABLES[kind])
    .innerJoin(
      customer,
      and(eq(customer.tenantId, table.tenantId), eq(customer.id, table.customerId)),
    )
    .where(and(seenCustomers(tx, sight), inArray(table.id, [...ids])));
}

const LEAST_DIGITS = 4;

/** Customers whose name, number, email, contact or town holds the text, those whose name begins with it first. */
export async function findCustomers(tx: CompanyTx, sight: Sight, text: string, limit: number) {
  const digits = text.replaceAll(/\D/gu, '');
  const isNumber = digits.length >= LEAST_DIGITS && /^[\d\s()+./-]+$/u.test(text);
  const phones = isNumber ? holdsText([customer.phone, customer.phone2], digits) : undefined;
  const ofContact = sql`${customer.id} in (select ${customerContact.customerId} from ${customerContact} where ${customerContact.tenantId} = ${sight.companyId} and ${holdsText(
    isNumber ? [customerContact.phone] : [customerContact.name],
    isNumber ? digits : text,
  )})`;
  const town = sql`${site.address} ->> 'city'`;
  return tx
    .select({ id: customer.id, name: customer.name, address: site.address })
    .from(customer)
    .leftJoin(
      site,
      and(
        eq(site.tenantId, customer.tenantId),
        sql`${site.id} = (select s.id from ${site} s where s.tenant_id = ${customer.tenantId} and s.customer_id = ${customer.id} and s.archived_at is null order by s.created_at, s.id limit 1)`,
      ),
    )
    .where(
      and(
        seenCustomers(tx, sight),
        isNull(customer.clearedAt),
        isNull(customer.archivedAt),
        or(holdsText([customer.name, customer.email, town], text), phones, ofContact),
      ),
    )
    .orderBy(
      desc(sql`${customer.name} ilike ${`${literal(text)}%`}`),
      asc(customer.name),
      asc(customer.id),
    )
    .limit(limit);
}

/** The lead that speaks for a customer: an open one, else the newest. */
export async function leadOfCustomer(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ id: lead.id })
    .from(lead)
    .where(
      and(eq(lead.tenantId, companyId), eq(lead.customerId, customerId), isNull(lead.archivedAt)),
    )
    .orderBy(desc(sql`${lead.outcome} = 'open'`), desc(lead.arrivedAt))
    .limit(1);
  return row?.id ?? null;
}

/** Whose each lead of a customer is and where its house stands, for who may see it. */
export async function peopleOfLeads(
  tx: CompanyTx,
  companyId: string,
  of: { readonly leadId: string } | { readonly customerId: string },
) {
  return tx
    .select({
      ownerId: lead.ownerId,
      designerId: lead.designerId,
      partnerId: lead.partnerId,
      address: site.address,
    })
    .from(lead)
    .innerJoin(site, and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId)))
    .where(
      and(
        eq(lead.tenantId, companyId),
        'leadId' in of ? eq(lead.id, of.leadId) : eq(lead.customerId, of.customerId),
      ),
    );
}

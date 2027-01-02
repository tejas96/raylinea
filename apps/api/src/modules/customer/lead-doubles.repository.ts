import { customer, customerContact, lead, site } from '@raylinea/db';
import type { DoubleReason } from '@raylinea/domain';
import { and, eq, inArray, isNull, ne, or, type SQL, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** By what somebody is looked for, as it is stored. */
export interface DoubleKeys {
  readonly phones: readonly string[];
  readonly email: string | null;
  readonly addressKey: string | null;
}

export interface FoundDouble {
  readonly customerId: string;
  readonly by: DoubleReason;
}

const MOST = 5;

/** The customers that have one of these already, by the surest sign. */
export async function findDoubles(
  tx: CompanyTx,
  companyId: string,
  { phones, email, addressKey }: DoubleKeys,
  exceptId?: string,
): Promise<FoundDouble[]> {
  const isHere = and(
    eq(customer.tenantId, companyId),
    isNull(customer.clearedAt),
    isNull(customer.archivedAt),
    exceptId === undefined ? undefined : ne(customer.id, exceptId),
  );
  const ids = async (by: DoubleReason, where: SQL | undefined): Promise<FoundDouble[]> => {
    const rows = await tx
      .select({ customerId: customer.id })
      .from(customer)
      .where(and(isHere, where))
      .limit(MOST);
    return rows.map(({ customerId }) => ({ customerId, by }));
  };
  const withPhone = [...phones];
  const found = [
    ...(withPhone.length === 0
      ? []
      : await ids(
          'phone',
          or(
            inArray(customer.phone, withPhone),
            inArray(customer.phone2, withPhone),
            sql`${customer.id} in (select ${customerContact.customerId} from ${customerContact} where ${customerContact.tenantId} = ${companyId} and ${inArray(customerContact.phone, withPhone)})`,
          ),
        )),
    ...(email === null ? [] : await ids('email', eq(customer.email, email))),
    ...(addressKey === null
      ? []
      : await ids(
          'address',
          sql`${customer.id} in (select ${site.customerId} from ${site} where ${site.tenantId} = ${companyId} and ${site.addressKey} = ${addressKey} and ${site.archivedAt} is null)`,
        )),
  ];
  const seen = new Set<string>();
  return found
    .filter(({ customerId }) => !seen.has(customerId) && seen.add(customerId))
    .slice(0, MOST);
}

/** The lead that stands for each customer: an open one, else the newest. */
export async function leadOfEach(tx: CompanyTx, companyId: string, customerIds: readonly string[]) {
  if (customerIds.length === 0) return [];
  return tx
    .selectDistinctOn([lead.customerId], {
      id: lead.id,
      customerId: lead.customerId,
      outcome: lead.outcome,
      stageId: lead.stageId,
      ownerId: lead.ownerId,
      name: customer.name,
      address: site.address,
    })
    .from(lead)
    .innerJoin(
      customer,
      and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId)),
    )
    .innerJoin(site, and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId)))
    .where(
      and(
        eq(lead.tenantId, companyId),
        inArray(lead.customerId, [...customerIds]),
        isNull(lead.archivedAt),
      ),
    )
    .orderBy(lead.customerId, sql`${lead.outcome} <> 'open'`, sql`${lead.arrivedAt} desc`);
}

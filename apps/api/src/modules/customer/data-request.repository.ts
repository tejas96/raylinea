import { customer, dataRequest, site } from '@raylinea/db';
import { and, asc, desc, eq, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type RequestRow = typeof dataRequest.$inferSelect;

/** With the name of who asked: open ones by their last day, answered ones the newest first. */
export async function requestsOf(
  tx: CompanyTx,
  companyId: string,
  { customerId, only }: { readonly customerId?: string; readonly only: 'open' | 'all' },
): Promise<{ readonly request: RequestRow; readonly name: string }[]> {
  return tx
    .select({ request: dataRequest, name: customer.name })
    .from(dataRequest)
    .innerJoin(
      customer,
      and(eq(customer.tenantId, dataRequest.tenantId), eq(customer.id, dataRequest.customerId)),
    )
    .where(
      and(
        eq(dataRequest.tenantId, companyId),
        customerId === undefined ? undefined : eq(dataRequest.customerId, customerId),
        only === 'open' ? isNull(dataRequest.answeredAt) : undefined,
      ),
    )
    .orderBy(
      sql`${dataRequest.answeredAt} desc nulls first`,
      sql`${dataRequest.answerBy} asc nulls last`,
      desc(dataRequest.createdAt),
    );
}

export async function addRequest(
  tx: CompanyTx,
  values: typeof dataRequest.$inferInsert,
): Promise<RequestRow> {
  return foundOne(await tx.insert(dataRequest).values(values).returning());
}

export async function lockRequest(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<RequestRow> {
  const rows = await tx
    .select()
    .from(dataRequest)
    .where(and(eq(dataRequest.tenantId, companyId), eq(dataRequest.id, id)))
    .for('update');
  return foundOne(rows);
}

export async function changeRequest(
  tx: CompanyTx,
  { tenantId, id }: RequestRow,
  values: Partial<RequestRow>,
): Promise<RequestRow> {
  const rows = await tx
    .update(dataRequest)
    .set(values)
    .where(and(eq(dataRequest.tenantId, tenantId), eq(dataRequest.id, id)))
    .returning();
  return foundOne(rows);
}

/** Where the person lives, for the times of a region's own law. */
export async function regionOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ region: sql<string | null>`${site.address} ->> 'region'` })
    .from(site)
    .where(and(eq(site.tenantId, companyId), eq(site.customerId, customerId)))
    .orderBy(asc(site.createdAt))
    .limit(1);
  return row?.region ?? null;
}

/** Open ones whose last day is near, and of which nobody was told since a day. */
export async function dueRequests(
  tx: CompanyTx,
  companyId: string,
  { until, toldBefore }: { readonly until: string; readonly toldBefore: string },
): Promise<RequestRow[]> {
  return tx
    .select()
    .from(dataRequest)
    .where(
      and(
        eq(dataRequest.tenantId, companyId),
        isNull(dataRequest.answeredAt),
        isNotNull(dataRequest.answerBy),
        lte(dataRequest.answerBy, until),
        or(isNull(dataRequest.remindedOn), lte(dataRequest.remindedOn, toldBefore)),
      ),
    )
    .for('update');
}
